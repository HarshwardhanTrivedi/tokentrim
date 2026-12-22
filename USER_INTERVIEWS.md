# User interviews

The brief asks for `CUSTOMER_CONVERSATIONS.md` and the submission form asks for `USER_INTERVIEWS.md`, so the same notes are in both files. [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md) is the original.

Three conversations with people who pay for LLM or AI APIs, held between 17 and 21 December 2026. Quotes are their words from my notes. Companies are left unnamed.

## 1. P.T., founder and CEO

- **Role:** Founder and CEO.
- **Company stage:** Early-stage EdTech company building a learning management system (LMS) portal for students, with AI-powered educational resources, assessments and document processing.
- **Monthly spend:** About $100–$200 a month, including OCR API costs.
- **Which models and for what:** Mathpix API and Mistral OCR for extracting text, mathematical equations, tables and structured information from textbooks, question papers, handwritten notes and educational PDFs.
- **How we talked:** Voice call, 17 December 2026, about 15 minutes. I did a three-month internship at this company, so I knew their LMS and document extraction workflow.

**What they said**
- "Our API expenses primarily depend on the number of pages we process. Sometimes we have to digitise entire textbooks and question banks, which significantly increases our monthly expenses."
- "We started exploring Mistral OCR alongside Mathpix to reduce our expenses. However, extraction accuracy is extremely important, especially when educational documents contain mathematical equations and complex tables."
- "TokenTrim would be useful if it could compare APIs that charge per page as well as those that charge per token. That would help us calculate the actual cost of processing an entire document."

**Most surprising thing:** Cost optimisation gets harder when providers use different pricing structures. A cheaper OCR service can also raise manual correction costs if its extraction is less accurate.

**What it changed in TokenTrim:** I would extend TokenTrim to support per-page pricing alongside per-token pricing, and add a document-processing calculator that compares the cost of a whole document across OCR providers.

## 2. A.T., full stack developer

- **Role:** Full stack developer.
- **Company stage:** 10-person SaaS startup with paying customers.
- **Monthly spend:** About $60–$100 a month.
- **Which models and for what:** OpenAI GPT-4o mini for customer support chatbots, and GPT-4o for complex queries and personalised recommendations.
- **How we talked:** Google Meet, 19 December 2026, about 12 minutes.

**What they said**
- "We mostly rely on the OpenAI usage dashboard and our backend logs to monitor expenses. We usually investigate the usage only when the monthly bill exceeds our expectations."
- "We tried reducing the maximum output tokens, but sometimes the responses were incomplete, and users had to ask the same question again. That increased the number of API calls."
- "The savings calculator in TokenTrim is useful, but I would also like to see how much each individual feature of our application is costing us."

**Most surprising thing:** Using fewer tokens doesn't always lower the bill. Shorter responses can lead to extra API calls and a worse experience for users.

**What it changed in TokenTrim:** I would add a cost breakdown per feature and a cost-per-request calculator, so developers can find their most expensive features and look at savings for each one separately.

## 3. R.M., AI/ML engineer

- **Role:** AI/ML engineer.
- **Company stage:** 25-person technology startup.
- **Monthly spend:** About $150–$250 a month.
- **Which models and for what:** Gemini 3.5 Flash-Lite for screening and information extraction, and Claude Sonnet 4.6 for evaluation and detailed written feedback.
- **How we talked:** WhatsApp voice call, 21 December 2026, about 10 minutes.

**What they said**
- "We use multiple API providers, so tracking expenses becomes a little inconvenient. We have to check individual dashboards and maintain a spreadsheet to calculate our overall monthly expenditure."
- "We started processing non-urgent requests in batches wherever discounted batch processing was available. It helped reduce expenses, but we still haven't properly calculated the overall savings."
- "I would definitely find TokenTrim useful if I could enter my current workload and see how much I would spend if our customer base doubled in the next few months."

**Most surprising thing:** Their biggest worry was predicting API costs as the company grows: how more customer demand would change their running costs and profitability.

**What it changed in TokenTrim:** I added "What if your usage grows?" to the report: it shows the same workloads at 2× to 10× today's volume, with and without the recommended changes. Cost tracking across providers is still an idea.
