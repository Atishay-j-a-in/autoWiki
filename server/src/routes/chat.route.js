import { Router } from "express";
import { inngest } from "../inngest/client.js";
import { parseRepo } from "../service/github.js";

const router = Router();

router.post("/", async (req, res) => {

    const githubToken = process.env.GITHUB_TOKEN;
    const { owner , repo , repokey } = parseRepo( req.body.repo );
    const question = req.body.question;

    console.log(`Asking question: "${question}" for repo: ${owner}/${repo} with key: ${repokey}`);
    const result = await inngest.send({
      name: "question/ask",
      data: {
        question: question,
        repo: repokey
      }
    });

    res.json({ answer: result });
});

export default router;
   