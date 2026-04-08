import express from "express";
import dotenv from "dotenv";
import connectDB from "./database/db.js";
import userRoute from "./routes/user.route.js"; 
import path from "path";
import { fileURLToPath } from "url";
import  cookieParser from "cookie-parser";
import cors from "cors";
import courseRoute from "./routes/course.route.js"
import mediaRoute from "./routes/media.route.js"
import purchaseRoute from "./routes/purchaseCourse.Route.js"
import courseProgressRoute from "./routes/courseProgress.route.js"
import errorHandler from "./middlewares/errorHandler.js";
import quizRoute from "./routes/quiz.route.js";
import { checkEmailTransport } from "./utils/emailService.js";

dotenv.config({
    path: fileURLToPath(new URL("../.env", import.meta.url)),
});
const app = express();
//const PORT = 8080
const PORT = process.env.PORT || 3000;
const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
// app.use((req, res, next) => {
//   console.log(`[${req.method}] ${req.originalUrl} and  ${req.url} `);
//   next();
// });
app.use(express.json());
app.use(cookieParser());
app.use(cors({
    origin: frontendUrl,
    credentials:true
}));
app.use("/api/v1/user",userRoute);
app.use("/api/v1/course",courseRoute);
app.use("/api/v1/media",mediaRoute);
app.use("/api/v1/purchase",purchaseRoute);
app.use("/api/v1/progress",courseProgressRoute);
app.use("/api/v1/quizzes",quizRoute);
app.use(errorHandler);

app.get("/home",(_,res)=>{
     res.status(200).json({
        success:true,
        message:"hello i m coming from backend"
     })

})

const startServer = async () => {
    const isDbConnected = await connectDB();
    if (!isDbConnected) {
        console.error("Server stopped: MongoDB connection failed. Check MONGO_URI and internet/DNS.");
        process.exit(1);
    }

    try {
        await checkEmailTransport();
        console.log("SMTP connection verified.");
    } catch (error) {
        console.error("SMTP not configured correctly:", error.message);
    }

    app.listen(PORT , () =>{
        console.log(`Server listen at port ${PORT}`);
    });
};

startServer();
