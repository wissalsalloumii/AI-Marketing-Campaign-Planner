# AI Marketing Campaign Planner

An AI-powered marketing campaign planning system that automates the creation, scheduling, validation, and human approval of social media content calendars.

Built with **n8n, Ollama, Llama 3.2, Docker, and JavaScript**, this project combines AI content generation with workflow automation and human-in-the-loop decision-making.

## Overview

Planning a social media campaign requires time, organization, and coordination between marketing teams.

The AI Marketing Campaign Planner aims to simplify this process by generating a structured marketing calendar from a user-provided brief.

The system uses an AI model to propose content, while n8n orchestrates the workflow, retrieves Moroccan public holidays, validates the generated calendar, and manages human approval or rejection.

## Key Features

- **Marketing Brief Submission:** Collect campaign information such as brand, industry, target audience, objectives, platforms, duration, frequency, budget, and tone.
- **AI Content Generation:** Generate social media content using a locally hosted Llama 3.2 model through Ollama.
- **Automatic Scheduling:** Calculate publication dates according to campaign duration and posting frequency.
- **Moroccan Public Holidays Integration:** Retrieve public holiday information through an external API to help avoid scheduling publications on holidays.
- **Calendar Validation:** Check publication dates, platforms, formats, required fields, and campaign constraints.
- **Automatic Correction:** Request AI correction when the generated calendar does not satisfy validation rules.
- **Human-in-the-Loop Approval:** Allow users to approve or reject a proposed calendar through a dedicated interface.
- **Rejection Feedback:** Collect a reason when a calendar is rejected.

## System Architecture

The application consists of three main components:

### 1. Frontend

A web interface developed with:

- HTML5
- CSS3
- JavaScript

It allows users to submit marketing briefs, view generated calendars, and approve or reject the proposed content.

### 2. Workflow Automation

**n8n** orchestrates the complete process:

1. Receive the marketing brief through a webhook.
2. Retrieve Moroccan public holidays.
3. Calculate the publication schedule.
4. Send the brief and schedule to the AI model.
5. Validate the generated calendar.
6. Request automatic correction if necessary.
7. Present the calendar for human approval.
8. Process the approval or rejection decision.

### 3. AI Model

The project uses:

- **Ollama** for local AI model execution.
- **Llama 3.2** for marketing content generation.

The model is accessed through its HTTP API.

## Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Frontend structure |
| CSS3 | User interface styling |
| JavaScript | Frontend interactions |
| n8n | Workflow automation and orchestration |
| Ollama | Local AI model execution |
| Llama 3.2 | AI content generation |
| Docker | n8n containerization |
| Nager.Date API | Public holiday information |
| Git & GitHub | Version control and source code hosting |


## Installation and Setup

### Prerequisites

Make sure you have installed:

- Docker Desktop
- Ollama
- Git
- Python 3

### 1. Clone the repository

```bash
git clone https://github.com/wissalsalloumii/AI-Marketing-Campaign-Planner.git

cd AI-Marketing-Campaign-Planner
```

### 2. Start n8n with Docker

```bash
docker compose up -d
```

Open n8n:

http://localhost:5678

### 3. Configure Ollama

Download the model:

```bash
ollama pull llama3.2
```

Start the Ollama server:

```bash
OLLAMA_HOST=0.0.0.0:11434 ollama serve
```

The n8n HTTP Request nodes use:

```text
http://host.docker.internal:11434/api/chat
```

This address allows the n8n Docker container to communicate with Ollama running on the host machine.

### 4. Import the n8n workflow

1. Open n8n at http://localhost:5678.
2. Import the JSON workflow located in the `n8n/` directory.
3. Verify the HTTP Request nodes and webhook configuration.
4. Activate the workflow.

### 5. Launch the frontend

Open another Terminal window:

```bash
python3 -m http.server 8080 --directory frontend
```

Open the application:

http://localhost:8080

Make sure the webhook URL and allowed origins match your local configuration.

## How It Works

**Step 1 — Submit a Marketing Brief**

The user provides campaign details through the frontend.

**Step 2 — Generate the Publication Schedule**

n8n calculates the expected publication dates and retrieves Moroccan public holidays.

**Step 3 — Generate Content with AI**

The marketing brief and official schedule are sent to the local Llama 3.2 model.

**Step 4 — Validate the Calendar**

The workflow checks whether the generated calendar respects the campaign constraints.

**Step 5 — Correct Invalid Results**

If validation fails, the workflow requests a corrected calendar from the AI model.

**Step 6 — Human Approval**

The proposed calendar is displayed in the frontend. The user can approve it or reject it with a reason.

## Human-in-the-Loop Architecture

Human approval is an important part of the system.

The workflow pauses while waiting for a decision. Once the user approves or rejects the calendar, n8n resumes execution and processes the corresponding decision.

This approach ensures that AI-generated content is not automatically treated as approved marketing content.

## Current Limitations

- Content quality depends on the capabilities of the selected local AI model.
- The application currently runs in a local development environment.
- Human approval is required before considering a calendar approved.
- Automatic publishing to social media platforms is not implemented.
- The system has not yet been deployed to a production environment.

## Future Improvements

- Evaluate stronger local and cloud-based AI models.
- Improve creative diversity and content quality.
- Add campaign performance analytics.
- Integrate social media publishing APIs.
- Add campaign history and persistent storage.
- Improve error handling and monitoring.
- Deploy the application to a production environment.

## Project Information

**Project:** AI Marketing Campaign Planner  
**Category:** Agentic AI & Workflow Automation  
**Academic Context:** Web Technologies, Agentic AI and AR/VR — Session 10  
**Institution:** ENSET Mohammedia — University Hassan II of Casablanca  
**Repository:** [GitHub - AI Marketing Campaign Planner](https://github.com/wissalsalloumii/AI-Marketing-Campaign-Planner)

---

*Developed as an academic project exploring the integration of local AI models, workflow automation, external tools, and human decision-making in marketing campaign management.*