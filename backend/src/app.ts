import express from "express";
import cors from "cors";
import authRouter from "./modules/auth/auth.routes";
import projectsRouter from "./modules/projects/projects.routes";
import sectionsRouter from "./modules/sections/sections.routes";
import boardsRouter from "./modules/boards/boards.routes";
import errorMiddleware from "./middleware/error.middleware";

export const app = express();

app.use(
  cors({
    origin: "http://localhost:3000",
    credentials: true,
  }),
);

app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/auth", authRouter);
app.use("/projects", projectsRouter);
app.use("/sections", sectionsRouter);
app.use("/boards", boardsRouter);

app.use(errorMiddleware);