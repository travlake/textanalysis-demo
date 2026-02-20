import os
import json
import tempfile

from flask import Flask, render_template, request, jsonify
from dotenv import load_dotenv
from google import genai
from PyPDF2 import PdfReader

load_dotenv(override=True)

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024  # 10MB limit

UPLOAD_FOLDER = os.path.join(os.path.dirname(__file__), "uploads")
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

ANALYSIS_PROMPT = """\
You are a financial text analyst. Analyze the following financial document and return a JSON object with exactly this structure (no markdown, no code fences, just raw JSON):

{
  "sentiment": {
    "score": <float from -1.0 (very bearish) to 1.0 (very bullish)>,
    "label": "<Bearish|Somewhat Bearish|Neutral|Somewhat Bullish|Bullish>",
    "explanation": "<2-3 sentence explanation of the overall sentiment>"
  },
  "topics": [
    {
      "topic": "<topic name>",
      "relevance": "<High|Medium|Low>",
      "summary": "<1-2 sentence summary>"
    }
  ],
  "narratives": [
    {
      "title": "<narrative title>",
      "description": "<2-3 sentence description>",
      "evidence": "<direct quote or close paraphrase from the text>"
    }
  ],
  "summary": "<3-5 sentence overall summary of the document>"
}

Return up to 8 topics and up to 5 narratives. Focus on financial relevance.

--- DOCUMENT START ---
%s
--- DOCUMENT END ---
"""


def extract_text(filepath: str) -> str:
    ext = os.path.splitext(filepath)[1].lower()
    if ext == ".pdf":
        reader = PdfReader(filepath)
        pages = [page.extract_text() or "" for page in reader.pages]
        return "\n".join(pages)
    else:
        with open(filepath, "r", encoding="utf-8", errors="replace") as f:
            return f.read()


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/analyze", methods=["POST"])
def analyze():
    if "file" not in request.files:
        return jsonify({"error": "No file uploaded"}), 400

    file = request.files["file"]
    if not file.filename:
        return jsonify({"error": "No file selected"}), 400

    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in (".pdf", ".txt"):
        return jsonify({"error": "Only PDF and TXT files are supported"}), 400

    # Save to temp file
    tmp = tempfile.NamedTemporaryFile(
        delete=False, dir=UPLOAD_FOLDER, suffix=ext
    )
    tmp_path = tmp.name
    tmp.close()
    try:
        file.save(tmp_path)
        text = extract_text(tmp_path)
    finally:
        os.unlink(tmp_path)

    if not text.strip():
        return jsonify({"error": "Could not extract any text from the file"}), 400

    # Truncate very long documents to ~30k chars to stay within token limits
    if len(text) > 30000:
        text = text[:30000] + "\n\n[Document truncated for analysis]"

    try:
        response = client.models.generate_content(
            model="gemini-2.0-flash",
            contents=ANALYSIS_PROMPT % text,
        )
        raw = response.text.strip()
        # Strip markdown code fences if present
        if raw.startswith("```"):
            raw = raw.split("\n", 1)[1]
            if raw.endswith("```"):
                raw = raw[:-3]
            raw = raw.strip()
        result = json.loads(raw)
    except json.JSONDecodeError:
        return jsonify({"error": "Failed to parse AI response. Please try again."}), 502
    except Exception as e:
        return jsonify({"error": f"Gemini API error: {str(e)}"}), 502

    return jsonify(result)


if __name__ == "__main__":
    app.run(debug=True, port=5000)
