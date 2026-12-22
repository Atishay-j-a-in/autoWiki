import { Router } from "express";
import { inngest } from "../inngest/client.js";
import { parseRepo } from "../service/github.js";

const router = Router();

router.post("/", async (req, res) => {

    const githubToken = process.env.GITHUB_TOKEN;
    const { owner , repo , repokey } = parseRepo( req.body.repo );

    console.log(`Indexing repo: ${owner}/${repo} with key: ${repokey}`);
    await inngest.send({
        name: "repo/index",
        data: { githubToken , owner , repo , repokey },
    });

    res.json({ repokey });
});

export default router;