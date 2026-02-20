# TextAnalysis

This project is a quick in-class demonstration of [Claude Code](https://docs.anthropic.com/en/docs/claude-code)'s capabilities. The entire application was scaffolded and developed with the help of Claude Code to showcase how an AI-powered CLI tool can rapidly build functional software.

## What It Does

TextAnalysis is a Flask web application that performs AI-driven financial document analysis. Upload a PDF or TXT file and the app uses Google's Gemini API to return:

- **Sentiment Analysis** -- a score and label ranging from Bearish to Bullish with an explanation.
- **Topic Extraction** -- up to 8 key topics identified in the document ranked by relevance.
- **Narrative Detection** -- up to 5 narratives pulled from the text with supporting evidence.
- **Summary** -- a concise 3-5 sentence overview of the document.

## Setup

1. **Install dependencies**
   ```
   pip install -r requirements.txt
   ```

2. **Set your Gemini API key** by creating a `.env` file in the project root:
   ```
   GEMINI_API_KEY=your_key_here
   ```

3. **Run the app**
   ```
   python app.py
   ```
   The server starts at `http://localhost:5000`.

## Usage

1. Open the app in your browser.
2. Upload a `.pdf` or `.txt` financial document (max 10 MB).
3. View the structured analysis results on screen.

## Tech Stack

- **Flask** -- web framework
- **Google Gemini 2.0 Flash** -- LLM for document analysis
- **PyPDF2** -- PDF text extraction
- **python-dotenv** -- environment variable management
