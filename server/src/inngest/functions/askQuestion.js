import { inngest } from "../client.js";

import { askQuestion } from "../../service/rag.js";

const askQuestionFunction = inngest.createFunction(
  { id: "ask-question", triggers: [{ event: "question/ask" }] },
  async ({ event, step }) => {
    const { question, repo } = event.data;
    const result = await step.run("ask-question", async () => {
      return askQuestion(question, repo);
    });

    return { answer: result };
  }
);

export default askQuestionFunction;