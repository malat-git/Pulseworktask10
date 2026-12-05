
import { GoogleGenAI } from "@google/genai";
import Task from "../models/Task.js";

export const generateTaskSummary = async (req, res) => {
  try {
    const { taskId } = req.params;

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        success: false,
        message: "Gemini API key is missing in backend .env"
      });
    }

    if (!/^[0-9a-fA-F]{24}$/.test(taskId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID"
      });
    }

    const task = await Task.findById(taskId)
      .populate("assignedTo", "name email")
      .populate("createdBy", "name email");

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found"
      });
    }

    if (
      req.user.role === "member" &&
      task.assignedTo?._id?.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to summarize this task"
      });
    }

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY
    });

    const prompt = `
You are a professional project management assistant.

Summarize the following task using only the information provided.

Task Title: ${task.title}
Description: ${task.description}
Priority: ${task.priority}
Status: ${task.status}
Due Date: ${new Date(task.dueDate).toLocaleDateString()}

Return these sections:
1. Task Summary
2. Main Objective
3. Important Action Points

Keep the response clear, useful and concise.
Do not invent missing information.
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt
    });

    const summary = response.text?.trim();

    if (!summary) {
      return res.status(502).json({
        success: false,
        message: "AI did not return a summary"
      });
    }

    return res.status(200).json({
      success: true,
      message: "AI task summary generated successfully",
      summary
    });

  } catch (error) {
    console.error("AI Summary Error:", error);

    return res.status(500).json({
      success: false,
      message:
        error.message || "Failed to generate AI summary"
    });
  }
};
