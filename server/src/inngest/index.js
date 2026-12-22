import { inngest } from "./client.js";
import  helloWorld  from "./functions/hello.js";
import  indexRepo from "./functions/indexRepo.js";
import askQuestion from "./functions/askQuestion.js";

const functions = [helloWorld, indexRepo , askQuestion];

export { inngest , functions };