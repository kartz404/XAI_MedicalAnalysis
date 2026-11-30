from PIL import Image, ImageDraw, ImageFont

def generate_prescription():
    # Create a blank white image
    img = Image.new('RGB', (800, 600), color = (255, 255, 255))
    d = ImageDraw.Draw(img)
    
    try:
        font_title = ImageFont.truetype("arial.ttf", 36)
        font_body = ImageFont.truetype("arial.ttf", 24)
        font_small = ImageFont.truetype("arial.ttf", 18)
    except:
        font_title = ImageFont.load_default()
        font_body = ImageFont.load_default()
        font_small = ImageFont.load_default()

    # Draw header
    d.text((50, 50), "CITY GENERAL HOSPITAL", fill=(0, 0, 0), font=font_title)
    d.text((50, 100), "Dr. Sarah Jenkins, MD", fill=(50, 50, 50), font=font_body)
    d.line([(50, 140), (750, 140)], fill=(0, 0, 0), width=2)

    # Patient info
    d.text((50, 160), "Patient Name: Test User", fill=(0, 0, 0), font=font_body)
    d.text((50, 200), "Date: " + "2024-03-24", fill=(0, 0, 0), font=font_body)
    
    # Rx symbol
    d.text((50, 250), "Rx", fill=(0, 0, 0), font=font_title)
    
    # Medications (Easy to read, 100% OCR accuracy)
    # Includes Ibuprofen (to trigger clash if patient profile has asthma or kidney issues)
    d.text((100, 320), "1. Amoxicillin 500mg - Take 1 capsule every 8 hours for 7 days.", fill=(0, 0, 0), font=font_body)
    d.text((100, 380), "2. Ibuprofen 400mg - Take 1 tablet every 6 hours as needed for pain.", fill=(0, 0, 0), font=font_body)
    d.text((100, 440), "3. Omeprazole 20mg - Take 1 capsule daily before breakfast.", fill=(0, 0, 0), font=font_body)

    # Footer
    d.line([(50, 520), (750, 520)], fill=(0, 0, 0), width=2)
    d.text((50, 540), "Signature: Dr. Sarah Jenkins", fill=(0, 0, 0), font=font_body)

    # Save exactly to the root folder so the user can find it
    filepath = "c:\\Users\\srira\\Downloads\\Final Yr\\PERFECT_DEMO_PRESCRIPTION.png"
    img.save(filepath)
    print(f"Perfect Demo Prescription saved to: {filepath}")

if __name__ == "__main__":
    generate_prescription()
