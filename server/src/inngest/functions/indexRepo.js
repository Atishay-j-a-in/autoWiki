import { inngest } from "../client.js";

import { fetchRepoFiles } from "../../service/github.js";
import { chunkFile } from "../../service/chunker.js";
import { saveChunks } from "../../service/vectorStore.js";

const indexRepo = inngest.createFunction(
  { id: "index-repo", triggers: [{ event: "repo/index" }] },
  async ({ event, step }) => {
    const { githubToken , owner , repo } = event.data;
    const repoName = repo.replace(/\.git$/, "")
    const repoKey = `${owner}/${repoName}`;

    
    const files = await step.run("fetch-repo-files", async () => {
        return fetchRepoFiles(githubToken, owner, repoName);
    });
    const chunks =await step.run("chunk-repo-files", async () => {
        return chunkFile(files, repoKey);
    });
    await step.run("save-chunks", async () => {
        return saveChunks(repoKey, chunks);
    });

      return { repo : repoKey, fileCount: files.length, chunkCount: chunks.length };
    }
);
  

export default indexRepo;