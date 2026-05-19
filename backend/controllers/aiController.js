const { GoogleGenerativeAI } = require('@google/generative-ai');
const Chat = require('../models/Chat');
const VoiceHistory = require('../models/VoiceHistory');

let aiClient;
try {
    if (process.env.GEMINI_API_KEY) {
        aiClient = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    } else {
        console.warn("GEMINI_API_KEY is not set in .env. AI features will fail.");
    }
} catch (e) {
    console.error("Error initializing Google Gen AI:", e);
}

exports.processChat = async (req, res) => {
    try {
        const { message } = req.body;
        const userId = req.user._id;

        // Save User Message
        await Chat.create({ userId, role: 'user', message });
        await VoiceHistory.create({ userId, command: message }); // Assuming all chat via voice for now

        let aiResponseText = "I am sorry sir, my cognitive processors are currently offline.";
        let aiFailed = false;

        if (aiClient) {
            try {
                // System prompt for Jarvis Persona
                const systemInstruction = `You are J.A.R.V.I.S, an advanced, highly intelligent, and polite AI virtual assistant. You were created to assist the user. Always refer to the user respectfully (e.g., 'Sir', or 'Boss'). Keep your answers concise, futuristic, and helpful.`;

                // Fetch recent history for context
                const history = await Chat.find({ userId }).sort({ timestamp: -1 }).limit(10);
                const formattedHistory = history.reverse().map(h => ({
                    role: h.role === 'user' ? 'user' : 'model',
                    parts: [{ text: h.message }]
                }));

                const modelNames = process.env.GEMINI_MODELS
                    ? process.env.GEMINI_MODELS.split(',').map(name => name.trim()).filter(Boolean)
                    : ['gemini-3-flash-preview', 'gemini-2.5-flash', 'gemini-1.5-flash', 'gemini-1.0'];
                let latestError;

                for (const modelName of modelNames) {
                    try {
                        console.log(`Trying Gemini model: ${modelName}`);
                        const model = aiClient.getGenerativeModel({
                            model: modelName,
                            systemInstruction: systemInstruction
                        });

                        const result = await model.generateContent(message);
                        const response = result?.response;

                        if (response && typeof response.text === 'function') {
                            aiResponseText = response.text();
                        } else if (typeof result === 'string') {
                            aiResponseText = result;
                        } else if (response && response.candidates && response.candidates[0]) {
                            const candidate = response.candidates[0];
                            const textParts = candidate?.content?.parts?.filter(p => p?.text).map(p => p.text).join(' ');
                            aiResponseText = textParts || aiResponseText;
                        }

                        // If we got a valid answer, stop retrying.
                        if (aiResponseText && aiResponseText !== "I am sorry sir, my cognitive processors are currently offline.") {
                            break;
                        }
                    } catch (modelError) {
                        latestError = modelError;
                        const errorText = String(modelError.message || modelError).toLowerCase();
                        // Retry on model not found, 404, rate limits, or quota errors by trying the next model
                        if (errorText.includes('404') || errorText.includes('not found') || errorText.includes('models/gemini-1.5') || errorText.includes('429') || errorText.includes('too many requests') || errorText.includes('quota')) {
                            console.warn(`Model ${modelName} failed (retryable), trying next model: ${errorText}`);
                            continue;
                        }
                        throw modelError;
                    }
                }

                if (aiResponseText === "I am sorry sir, my cognitive processors are currently offline." && latestError) {
                    throw latestError;
                }
            } catch (aiError) {
                aiFailed = true;
                console.error("Gemini API Error:", aiError);
                aiResponseText = `Error from AI Server: ${aiError.name || "AIError"}: ${aiError.message || "Unknown error occurred"}`;
            }
        } else {
             aiResponseText = "API Key not initialized on the server. Please restart the backend.";
        }

        // Save AI Response
        await Chat.create({ userId, role: 'ai', message: aiResponseText });

        // Provide a fallback search URL when AI fails or API key missing
        const fallbackSearchUrl = (aiFailed || !aiClient) && message
            ? `https://www.google.com/search?q=${encodeURIComponent(message)}`
            : null;

        res.json({ response: aiResponseText, aiError: aiFailed, fallbackSearchUrl });

    } catch (error) {
        console.error("Process Chat Error:", error);
        res.status(500).json({ message: 'Server error processing command.' });
    }
};

exports.getHistory = async (req, res) => {
    try {
        const history = await Chat.find({ userId: req.user._id }).sort({ timestamp: -1 }).limit(50);
        res.json(history);
    } catch (error) {
        console.error("Get History Error:", error);
        res.status(500).json({ message: 'Error fetching history.' });
    }
};
