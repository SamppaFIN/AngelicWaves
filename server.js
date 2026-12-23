// Static server for Heroku. GitHub Pages does not use this file.
import path from "node:path";
import express from "express";

const app = express();
const port = process.env.PORT || 5000;

app.use(express.static(path.join(import.meta.dirname, "dist")));

app.listen(port, () => console.log(`AngelicVoices listening on ${port}`));
