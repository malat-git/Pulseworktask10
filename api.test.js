
import { jest } from "@jest/globals";
import request from "supertest";
import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

let app;
let User;
let agent;

const testEmail = `pulsetest${Date.now()}@gmail.com`;
const testPassword = "PulseTest@123";

beforeAll(async () => {
    const appModule = await import("./app.js");
    const userModule = await import("./models/User.js");

    app = appModule.default;
    User = userModule.default;

    await mongoose.connect(process.env.MONGO_URI);

    agent = request.agent(app);
});

afterAll(async () => {
    if (User) {
        await User.deleteOne({ email: testEmail });
    }

    await mongoose.disconnect();
});

describe("PulseWorks AI API Tests", () => {

    // REGISTER TESTS
    describe("POST /api/auth/register", () => {

        test("Should register a new user", async () => {
            const response = await request(app)
                .post("/api/auth/register")
                .send({
                    name: "Pulse Test User",
                    email: testEmail,
                    password: testPassword
                });

            expect(response.status).toBe(201);
            expect(response.body.success).toBe(true);
            expect(response.body.user.email).toBe(testEmail);
        });

        test("Should reject invalid registration data", async () => {
            const response = await request(app)
                .post("/api/auth/register")
                .send({
                    name: "A",
                    email: "invalid-email",
                    password: "123"
                });

            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);
        });

        test("Should reject duplicate email", async () => {
            const response = await request(app)
                .post("/api/auth/register")
                .send({
                    name: "Pulse Test User",
                    email: testEmail,
                    password: testPassword
                });

            expect(response.status).toBe(409);
        });
    });

    // LOGIN TESTS
    describe("POST /api/auth/login", () => {

        test("Should login with valid credentials", async () => {
            const response = await agent
                .post("/api/auth/login")
                .send({
                    email: testEmail,
                    password: testPassword
                });

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.message).toBe("Login successful");
        });

        test("Should reject incorrect password", async () => {
            const response = await request(app)
                .post("/api/auth/login")
                .send({
                    email: testEmail,
                    password: "WrongPassword123"
                });

            expect(response.status).toBe(401);
            expect(response.body.success).toBe(false);
        });

        test("Should reject invalid email", async () => {
            const response = await request(app)
                .post("/api/auth/login")
                .send({
                    email: "wrong-email",
                    password: testPassword
                });

            expect(response.status).toBe(400);
        });
    });

    // DASHBOARD TESTS
    describe("GET /api/dashboard/stats", () => {

        test("Should return dashboard statistics for logged-in user", async () => {
            const response = await agent
                .get("/api/dashboard/stats");

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.stats).toHaveProperty("totalTasks");
            expect(response.body.stats).toHaveProperty("pendingTasks");
            expect(response.body.stats).toHaveProperty("inProgressTasks");
            expect(response.body.stats).toHaveProperty("completedTasks");
            expect(response.body).toHaveProperty("recentTasks");
        });

        test("Should reject dashboard access without login", async () => {
            const response = await request(app)
                .get("/api/dashboard/stats");

            expect(response.status).toBe(401);
            expect(response.body.success).toBe(false);
        });
    });

    // ANALYTICS ROUTE AVAILABILITY
    describe("Analytics API availability", () => {

        test("Should report that the separate analytics endpoint is unavailable", async () => {
            const response = await request(app)
                .get("/api/analytics");

            expect(response.status).toBe(404);
            expect(response.body.message).toBe("API route not found");
        });
    });

});
