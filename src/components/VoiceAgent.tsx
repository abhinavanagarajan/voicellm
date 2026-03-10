'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Mic, Phone, X, ShieldCheck, HeartPulse } from 'lucide-react';
import { motion } from 'framer-motion';

export const VoiceAgent = ({ instructions }: { instructions: string }) => {
    const [isCalling, setIsCalling] = useState(false);
    const [vapiStatus, setVapiStatus] = useState<string>('idle');
    const socketRef = useRef<WebSocket | null>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const audioQueueRef = useRef<string[]>([]);

    const stopCall = () => {
        setIsCalling(false);
        setVapiStatus('idle');
        socketRef.current?.close();
        mediaRecorderRef.current?.stop();
        if (audioContextRef.current) {
            audioContextRef.current.close();
        }
    };

    const handleToggleCall = async () => {
        if (isCalling) {
            stopCall();
        } else {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                setIsCalling(true);
                setVapiStatus('active');

                const socket = new WebSocket('ws://localhost:8080/media-stream');
                socketRef.current = socket;

                // Setup Audio Context for Raw PCM (16kHz Mono)
                const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
                audioContextRef.current = audioContext;
                const source = audioContext.createMediaStreamSource(stream);
                const processor = audioContext.createScriptProcessor(4096, 1, 1);

                source.connect(processor);
                processor.connect(audioContext.destination);

                socket.onopen = () => {
                    socket.send(JSON.stringify({ event: 'web-start' }));
                };

                socket.onmessage = async (event) => {
                    const data = JSON.parse(event.data);
                    if (data.event === 'media' && data.media?.payload) {
                        const audio = new Audio(`data:audio/mp3;base64,${data.media.payload}`);
                        audio.onplay = () => setVapiStatus('speaking');
                        audio.onended = () => setVapiStatus('active');
                        audio.play().catch(e => console.error("Playback failed:", e));
                    }
                };

                processor.onaudioprocess = (e) => {
                    if (socket.readyState === WebSocket.OPEN) {
                        const inputData = e.inputBuffer.getChannelData(0);
                        // Convert float32 to int16 PCM
                        const pcm16 = new Int16Array(inputData.length);
                        for (let i = 0; i < inputData.length; i++) {
                            const s = Math.max(-1, Math.min(1, inputData[i]));
                            pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
                        }
                        const base64 = btoa(new Uint8Array(pcm16.buffer).reduce((data, byte) => data + String.fromCharCode(byte), ''));
                        socket.send(JSON.stringify({
                            event: 'media',
                            media: { payload: base64 }
                        }));
                    }
                };

            } catch (err) {
                console.error("Mic access denied or socket error:", err);
                setVapiStatus('error');
                setIsCalling(false);
            }
        }
    };

    const playBase64Audio = (base64: string) => {
        const audio = new Audio(`data:audio/mp3;base64,${base64}`);
        audio.play();
    };

    return (
        <div className="glass-card p-8 flex flex-col items-center gap-6 w-full max-w-md mx-auto">
            <div className="w-full flex justify-between items-center mb-2">
                <div className="flex items-center gap-2">
                    <HeartPulse className="text-blue-500" size={24} />
                    <h2 className="text-xl font-semibold">Free Local Agent</h2>
                </div>
                <div className={`px-3 py-1 rounded-full text-xs font-medium uppercase tracking-wider ${isCalling ? 'bg-green-500/20 text-green-400' : 'bg-slate-500/20 text-slate-400'}`}>
                    {isCalling ? 'LIVE' : 'IDLE'}
                </div>
            </div>

            <div className="relative flex items-center justify-center py-6">
                <div className={`voice-visualizer transition-all duration-500 ${isCalling ? 'scale-110' : 'scale-100 opacity-50'}`}>
                    <Mic className="text-white z-10" size={32} />
                    {isCalling && (
                        <div className="absolute inset-0 rounded-full animate-ping bg-blue-500/40" />
                    )}
                </div>
            </div>

            <div className="text-center">
                <h3 className="text-2xl font-bold mb-2">
                    {isCalling ? "I'm listening..." : "Lumiere Local AI"}
                </h3>
                <p className="text-slate-400 text-sm max-w-xs mx-auto">
                    {isCalling
                        ? "Privacy-first: Your audio is staying on this machine."
                        : "Click below to start an offline private consultation."}
                </p>
            </div>

            <button
                onClick={handleToggleCall}
                className={`btn-primary w-full py-4 text-lg justify-center transition-all ${isCalling ? 'bg-red-500 shadow-red-500/40 hover:bg-red-600' : 'bg-blue-600'}`}
            >
                {isCalling ? (
                    <>
                        <X size={20} /> Stop Consultation
                    </>
                ) : (
                    <>
                        <Phone size={20} /> Start Local Call
                    </>
                )}
            </button>

            <div className="flex flex-col gap-2 w-full mt-2 text-[10px] text-slate-500 border-t border-white/5 pt-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1"><ShieldCheck size={12} /> 100% Local</div>
                    <div className="flex items-center gap-1"><Mic size={12} /> Whisper STT</div>
                </div>
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1"><HeartPulse size={12} /> Privacy First</div>
                    <div className="flex items-center gap-1"><MessageCircle size={12} /> Llama 3</div>
                </div>
            </div>
        </div>
    );
};

import { MessageCircle } from 'lucide-react';
