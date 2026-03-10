from twilio.rest import Client

# 1. Fill these from your Twilio Console (https://console.twilio.com)
ACCOUNT_SID = 'AC...' 
AUTH_TOKEN = '...'

# 2. Your Twilio number (+1870...)
TWILIO_NUMBER = '+18706415906'

# 3. Your personal verified Indian phone number (with +91)
YOUR_PHONE = '+91...'

client = Client(ACCOUNT_SID, AUTH_TOKEN)

print("🚀 Triggering AI Outbound Call...")
call = client.calls.create(
    url='https://photoemissive-superattainable-turner.ngrok-free.dev/voice',
    to=YOUR_PHONE,
    from_=TWILIO_NUMBER
)

print(f"📞 Calling your phone now! (SID: {call.sid})")
print("Make sure your Voice Gateway and Ngrok are still running.")
