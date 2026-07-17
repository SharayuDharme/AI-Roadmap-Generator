from flask import Flask, render_template, request, jsonify
from google import genai
from google.genai import types
from dotenv import load_dotenv
import os

# =====================================================
# Load Environment Variables
# =====================================================

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

if not GEMINI_API_KEY:
    raise ValueError("GEMINI_API_KEY not found in .env file")

# =====================================================
# Gemini Client
# =====================================================

client = genai.Client(api_key=GEMINI_API_KEY)

# =====================================================
# Flask App
# =====================================================

app = Flask(__name__)

# =====================================================
# System Prompt
# =====================================================

SYSTEM_PROMPT = """
You are an expert AI Study Planner.

Your task is to create professional, personalized study roadmaps.

Rules:

- Do NOT greet the user.
- Start directly with the roadmap.
- Use Markdown formatting.
- Divide the roadmap week-wise.
- Divide each week into days.
- Mention learning topics.
- Include practice tasks.
- Include revision sessions.
- Suggest mini projects.
- Recommend free resources.
- End with motivational tips.
- Keep the response clean and professional.
"""

# =====================================================
# AI Function
# =====================================================

def ai_study_planner(
    topic,
    duration,
    level,
    hours,
    goal,
    learning_style,
    target_date
):

    prompt = f"""

Create a professional AI Study Roadmap.

Student Details

Subject: {topic}

Duration: {duration}

Current Level: {level}

Study Hours Per Day: {hours}

Learning Style: {learning_style}

Goal: {goal}

Target Date: {target_date}

Return the answer ONLY in Markdown.

Use this structure exactly:

# 📚 Study Roadmap

## 📅 Week 1

### 📘 Day 1

- Topics
- Practice
- Revision

### 📘 Day 2

...

Repeat until the duration finishes.

After roadmap create

# 🎯 Mini Project

Explain one mini project.

# 📚 Resources

Recommend

- YouTube Channels
- Documentation
- Websites

# 💡 Study Tips

Give five concise study tips.

"""

    try:

        response = client.models.generate_content(

            model="gemini-2.5-flash",

            config=types.GenerateContentConfig(

                system_instruction=SYSTEM_PROMPT,

                temperature=0.5,

                max_output_tokens=8192

            ),

            contents=prompt

        )

        return response.text

    except Exception as e:

        print("Gemini Error:", e)

        return f"❌ Gemini Error:\n\n{str(e)}"


# =====================================================
# Routes
# =====================================================

@app.route("/")
def home():
    return render_template("index.html")


# =====================================================
# Generate API
# =====================================================

@app.route("/generate", methods=["POST"])
def generate():

    try:

        data = request.get_json()

        topic = data.get("topic", "").strip()
        duration = data.get("duration", "").strip()
        level = data.get("level", "").strip()
        hours = data.get("hours", "").strip()
        goal = data.get("goal", "").strip()
        learning_style = data.get("learningStyle", "").strip()
        target_date = data.get("targetDate", "").strip()

        if topic == "":
            return jsonify({
                "error": "Please enter a subject."
            }), 400

        plan = ai_study_planner(

            topic,

            duration,

            level,

            hours,

            goal,

            learning_style,

            target_date

        )

        return jsonify({

            "success": True,

            "plan": plan

        })

    except Exception as e:

        print("Server Error:", e)

        return jsonify({

            "success": False,

            "error": str(e)

        }), 500


# =====================================================
# Run Flask
# =====================================================

if __name__ == "__main__":

    app.run(
        debug=True,
        host="0.0.0.0",
        port=5000
    )