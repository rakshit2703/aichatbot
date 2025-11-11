import { Request, Response, NextFunction } from "express";
import User from "../models/user-model.js";
// 1. New imports: Get Content and GoogleGenAI types from the new package
import { Content, GoogleGenAI } from "@google/genai";
import { configureGemini } from "../configs/open-ai-config.js";

// Note: Removed unused OpenAI imports: ChatCompletionRequestMessage, OpenAIApi

export const generateChatCompletion = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const { message } = req.body;

        const user = await User.findById(res.locals.jwtData.id);
        if (!user) {
            return res.status(401).json("User not registered / token malfunctioned");
        }

        // --- GEMINI SPECIFIC CHAT LOGIC ---

        // 2. Map existing user chats to the Gemini SDK's 'Content' format.
        // - Gemini uses 'model' instead of 'assistant' for AI responses.
        // - The message text must be nested inside the 'parts' array.
        const history: Content[] = user.chats.map(({ role, content }) => ({
            role: role === 'assistant' ? 'model' : role,
            parts: [{ text: content }],
        })) as Content[];

        // Add the new user message to the history for the API call
        const newUserMessage: Content = { role: "user", parts: [{ text: message }] };
        history.push(newUserMessage);

        // save the user's message inside the real user object (using existing DB schema)
        user.chats.push({ content: message, role: "user" });

        // 3. Instantiate the Gemini client
        const ai: GoogleGenAI = configureGemini(); // Assuming configureGemini() returns the initialized client

        // 4. Make request to Gemini API
        const chatResponse = await ai.models.generateContent({
            model: "gemini-2.5-flash", // Using a current and fast Gemini model
            contents: history, // Send the full history
        });

        // 5. Extract the response text
        const modelResponseText = chatResponse.text;
        
        // Push latest response to db (using existing DB schema: role: "assistant")
        user.chats.push({ 
            content: modelResponseText, 
            role: "assistant" 
        });
        
        await user.save();

        return res.status(200).json({ chats: user.chats });
    } catch (error) {
        // Log the error using console.error for better clarity in the console
        console.error("Gemini API Error:", error);
        // @ts-ignore
        return res.status(500).json({ message: error.message });
    }
};

export const getAllChats = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const user = await User.findById(res.locals.jwtData.id); // get variable stored in previous middleware
        
        if (!user)
            return res.status(401).json({
                message: "ERROR",
                cause: "User doesn't exist or token malfunctioned",
            });

        if (user._id.toString() !== res.locals.jwtData.id) {
            return res
                .status(401)
                .json({ message: "ERROR", cause: "Permissions didn't match" });
        }
        return res.status(200).json({ message: "OK", chats: user.chats });
    } catch (err) {
        console.log(err);
        // @ts-ignore
        return res.status(200).json({ message: "ERROR", cause: err.message });
    }
};

export const deleteAllChats = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const user = await User.findById(res.locals.jwtData.id); // get variable stored in previous middleware
        
        if (!user)
            return res.status(401).json({
                message: "ERROR",
                cause: "User doesn't exist or token malfunctioned",
            });

        if (user._id.toString() !== res.locals.jwtData.id) {
            return res
                .status(401)
                .json({ message: "ERROR", cause: "Permissions didn't match" });
        }

        //@ts-ignore
        user.chats = []
        await user.save()
        return res.status(200).json({ message: "OK", chats: user.chats });
    } catch (err) {
        console.log(err);
        // @ts-ignore
        return res.status(200).json({ message: "ERROR", cause: err.message });
    }
};