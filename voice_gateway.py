import os
import json
import base64
import asyncio
import logging
import requests
from fastapi import FastAPI, WebSocket, Request, Response
from fastapi.responses import HTMLResponse
from twilio.twiml.voice_response import VoiceResponse, Connect
from twilio.rest import Client
import whisper
import tempfile
from gtts import gTTS
from pydub import AudioSegment
import io

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI()

# OLLAMA Config
OLLAMA_URL = "http://localhost:11434/api/generate"
SYSTEM_PROMPT = """You are Dr. Aria's Assistant at Lumiere Hospital. 
Investigate patient symptoms empathetically and book appointments.
Ask about onset, severity, and context.
If urgent (chest pain), tell them to call 911.
To book, ask for name and phone. 
When ready to book, output a special tag: [BOOK: Name, Phone, Symptoms, Time]"""

# Load Whisper model locally (Free) - Using 'tiny' for speed
logger.info("Loading Whisper model (tiny for performance)...")
stt_model = whisper.load_model("tiny")

@app.post("/voice")
async def voice(request: Request):
    """Handle incoming Twilio calls"""
    response = VoiceResponse()
    
    # Start the conversation
    response.say("Welcome to Lumiere General Hospital. I am Aria's AI assistant. Please describe your symptoms or tell me how you are feeling.")
    
    # Connect to local WebSocket for real-time processing
    # Note: Twilio needs a public URL (e.g. via ngrok)
    host = request.headers.get("host")
    connect = Connect()
    connect.stream(url=f"wss://{host}/media-stream")
    response.append(connect)
    
    # Pause to allow stream
    response.pause(length=600)
    
    return Response(content=str(response), media_type="application/xml")

@app.websocket("/media-stream")
async def handle_media_stream(websocket: WebSocket):
    """Process audio from phone (Twilio) or Web Browser"""
    await websocket.accept()
    logger.info("☎️ Source connected via WebSocket")
    
    audio_buffer = bytearray()
    is_web = False
    
    try:
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)
            
            if message.get('event') == "web-start":
                is_web = True
                logger.info("🌍 Web browser stream started")
                greeting = "Welcome to your local hospital assistant. How can I help you today?"
                tts_audio = generate_tts(greeting, is_web=True)
                await websocket.send_json({
                    "event": "media",
                    "media": { "payload": base64.b64encode(tts_audio).decode('utf-8') }
                })
                continue

            if message.get('event') == "media":
                payload = base64.b64decode(message['media']['payload'])
                audio_buffer.extend(payload)
                
                # Threshold: 160k bytes = 5 seconds of 16kHz PCM16 Mono
                # Phone mulaw: 64k bytes = 8 seconds of 8kHz
                threshold = 160000 if is_web else 64000 
                
                if len(audio_buffer) > threshold:
                    logger.info(f"🎤 Processing {len(audio_buffer)} bytes of speech...")
                    
                    text = transcribe_audio(audio_buffer, is_web=is_web)
                    audio_buffer = bytearray()
                    
                    if text.strip() and len(text) > 5:
                        logger.info(f"🗣️ User: {text}")
                        ai_response = query_ollama(text)
                        
                        if ai_response:
                            logger.info(f"🤖 AI: {ai_response}")
                            if "[BOOK:" in ai_response:
                                process_booking(ai_response)
                            
                            tts_audio = generate_tts(ai_response, is_web=is_web)
                            await websocket.send_json({
                                "event": "media",
                                "media": { "payload": base64.b64encode(tts_audio).decode('utf-8') }
                            })

    except Exception as e:
        logger.error(f"WebSocket session closed: {e}")
    finally:
        try:
            # Only try to close if it hasn't been closed already
            if websocket.client_state.value == 1: # CONNECTED
                await websocket.close()
        except:
            pass

def transcribe_audio(audio_data, is_web=False):
    """Convert raw mono audio to text using Whisper"""
    try:
        if is_web:
            # Browser sends 16kHz Mono PCM16
            audio = AudioSegment(
                data=bytes(audio_data),
                sample_width=2,
                frame_rate=16000,
                channels=1
            )
        else:
            # Twilio sends 8kHz mulaw
            audio = AudioSegment.from_file(io.BytesIO(audio_data), format="mulaw", frame_rate=8000, channels=1, sample_width=1)
            
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=True) as temp_wav:
            audio.export(temp_wav.name, format="wav")
            result = stt_model.transcribe(temp_wav.name)
            return result["text"]
    except Exception as e:
        logger.error(f"STT Error: {e}")
        return ""

def query_ollama(prompt):
    """Get response from local Ollama LLM"""
    payload = {
        "model": "llama3",
        "prompt": f"{SYSTEM_PROMPT}\n\nPatient: {prompt}\nAssistant:",
        "stream": False
    }
    try:
        # Increase timeout for slower local CPUs
        response = requests.post(OLLAMA_URL, json=payload, timeout=30)
        return response.json().get("response", "I'm listening, please continue.")
    except Exception as e:
        logger.error(f"Ollama Error: {e}")
        return "I'm sorry, my systems are currently processing. Can you please repeat that?"

def query_ollama(prompt):
    """Get response from local Ollama LLM"""
    payload = {
        "model": "llama3",
        "prompt": f"{SYSTEM_PROMPT}\n\nPatient: {prompt}\nAssistant:",
        "stream": False
    }
    try:
        response = requests.post(OLLAMA_URL, json=payload, timeout=15)
        return response.json().get("response", "I'm listening, please continue.")
    except Exception:
        # Fallback if Ollama is not running
        return "I'm sorry, my systems are currently processing. Can you please repeat that?"

def generate_tts(text, is_web=False):
    """Generate audio from text using gTTS (Free)"""
    try:
        # Clean response of metadata
        clean_text = text.split("[BOOK:")[0].replace("[BOOK:", "").strip()
        tts = gTTS(text=clean_text, lang='en')
        with io.BytesIO() as f:
            tts.write_to_fp(f)
            f.seek(0)
            
            if is_web:
                # Return standard mp3 for browser playback
                return f.read()
            else:
                # Convert mp3 to mulaw for Twilio phone line
                audio = AudioSegment.from_file(f, format="mp3")
                mulaw_audio = audio.set_frame_rate(8000).set_channels(1).export(format="ulaw")
                return mulaw_audio.read()
    except Exception as e:
        logger.error(f"TTS Error: {e}")
        return b""

def process_booking(tag_string):
    """Integrates with the Dashboard's database"""
    try:
        appointments_path = os.path.join(os.getcwd(), 'data/appointments.json')
        if os.path.exists(appointments_path):
            with open(appointments_path, 'r') as f:
                data = json.load(f)
            
            # Extract details from tag [BOOK: Name, Phone, Symptoms, Time]
            details = tag_string.split("[BOOK:")[1].split("]")[0]
            
            new_apt = {
                "id": f"tel-{os.urandom(3).hex()}",
                "name": "Phone Lead",
                "phone": "Inbound Call",
                "symptoms": details,
                "time": "TBD (AI Scheduled)",
                "createdAt": "2024-03-09T19:00:00Z",
                "status": "booked"
            }
            data.append(new_apt)
            with open(appointments_path, 'w') as f:
                json.dump(data, f, indent=2)
            logger.info("✅ Appointment saved to Hospital DB")
    except Exception as e:
        logger.error(f"DB Error: {e}")

if __name__ == "__main__":
    import uvicorn
    # 8080 avoids common macOS port conflicts
    uvicorn.run(app, host="127.0.0.1", port=8080)
