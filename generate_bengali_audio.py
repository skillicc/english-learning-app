# -*- coding: utf-8 -*-
"""
Bengali Hint Audio Generator
This script uses Google TTS to create MP3 audio files for Bengali hints
"""

from gtts import gTTS
import os
import sys

# Fix encoding for Windows
sys.stdout.reconfigure(encoding='utf-8')

# All Bengali hints - matching sentences.js exactly
hints = [
    {"id": 51, "hint": "আবার বলুন"},
    {"id": 52, "hint": "ধন্যবাদ"},
    {"id": 53, "hint": "ভাবতে দিন"},
    {"id": 54, "hint": "দারুণ আইডিয়া"},
    {"id": 55, "hint": "সম্পূর্ণ একমত"},
    {"id": 56, "hint": "অসুবিধার জন্য দুঃখিত"},
    {"id": 57, "hint": "সাহায্য করবেন?"},
    {"id": 58, "hint": "সত্যিই কৃতজ্ঞ"},
    {"id": 59, "hint": "একটা প্রশ্ন করি?"},
    {"id": 60, "hint": "বুঝেছি"},
    {"id": 61, "hint": "পরে জানাবো"},
    {"id": 62, "hint": "সময় নিন"},
    {"id": 63, "hint": "অপেক্ষায় আছি"},
    {"id": 64, "hint": "কথা বলে ভালো লাগলো"},
    {"id": 65, "hint": "সব ভালো হোক"},
    {"id": 66, "hint": "আস্তে বলুন"},
    {"id": 67, "hint": "শুনে খারাপ লাগলো"},
    {"id": 68, "hint": "আপনি দয়ালু"},
    {"id": 69, "hint": "যোগ দিতে চাই"},
    {"id": 70, "hint": "কিছু লাগলে বলবেন"},
    {"id": 71, "hint": "নাম শুনিনি"},
    {"id": 72, "hint": "সাহায্য করতে পেরে খুশি"},
    {"id": 73, "hint": "মনে রাখবো"},
    {"id": 74, "hint": "এটাই বলতে চেয়েছি"},
    {"id": 75, "hint": "দিনটি সুন্দর হোক"},
    {"id": 106, "hint": "পুরোপুরি একমত"},
    {"id": 107, "hint": "মতামত জানাবেন"},
    {"id": 108, "hint": "সাহায্য করতে পারবেন?"},
    {"id": 109, "hint": "চমৎকার হবে"},
    {"id": 110, "hint": "কথা বলে ভালো লাগলো"},
]

# Create audio folder
output_dir = "c:/Users/bd/Desktop/english/public/audio/hints"
os.makedirs(output_dir, exist_ok=True)

print("Starting Bengali audio generation...")
print("=" * 50)

success_count = 0
for item in hints:
    hint_id = item["id"]
    hint_text = item["hint"]
    output_file = f"{output_dir}/hint_{hint_id}.mp3"

    try:
        # Create Bengali audio using Google TTS
        tts = gTTS(text=hint_text, lang='bn', slow=False)
        tts.save(output_file)
        print(f"OK {hint_id}: {hint_text}")
        success_count += 1
    except Exception as e:
        print(f"FAIL {hint_id}: {e}")

print("=" * 50)
print(f"Done! {success_count}/{len(hints)} audio files created.")
print(f"Files saved to: {output_dir}/")
