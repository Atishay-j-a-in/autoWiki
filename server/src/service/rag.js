import { ChatOpenRouter } from "@langchain/openrouter";
import { search } from "./vectorStore.js";

// const model = new ChatOpenRouter(
//   "nvidia/nemotron-3.5-super-vl:free",
//   {apiKey: process.env.OPENROUTER_API_KEY}
// );

// const response = await model.invoke([
//   { role: "system", content: "you are a funny assistant. you always make jokes and respond in a humorous way." },
//   { role: "user", content: " my name is kay" },
// ]);

// console.log(response.content);

function toText( content ){
    if(typeof content === "string"){
        return content;
    }
    if(Array.isArray(content)){
        return content.map( toText ).join("\n");
    }
    return String(content ?? "");
}

export async function askQuestion(question, repoKey) {
    const docs = await search(question, repoKey);
    const context = docs.map( doc => `File: ${doc.metadata.path}\n${doc.pageContent}`).join("\n\n");

    const llm = new ChatOpenRouter(
        "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
        {apiKey: process.env.OPENROUTER_API_KEY}
    );
    const response = await llm.invoke([
        { role: "system", content: "you are a helper assistant, use the context given to answer in well defined points." },
        { role: "user", content: `Context:\n${context}\n\nQuestion:\n${question}` },
    ]);

    return {
        answer: toText(response.content),
        source: [...new Set(docs.map(doc => doc.metadata.path))],
    };
}
    
