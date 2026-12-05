import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";

const rl = createInterface({
  input: stdin,
  output: stdout,
});

const question = await rl.question("Nome: ");

console.log(question);

rl.close();
