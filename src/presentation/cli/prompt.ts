import { createInterface, type Interface } from "node:readline/promises";
import { stdin, stdout } from "node:process";

interface Question {
    text: string;
    optional?: boolean;
}

export class Prompt {
    private readonly rl: Interface;

    constructor() {
        this.rl = createInterface({
            input: stdin,
            output: stdout,
        });
    }

    async ask(question: Question): Promise<string> {
        let answer: string;

        if (!question.optional) {
            do {
                answer = (await this.rl.question(question.text)).trim();
            } while (!answer);
        } else {
            answer = (await this.rl.question(question.text)).trim();
        }

        return answer;
    }

    async confirm(question: string): Promise<boolean> {
        const answer = await this.rl.question(`${question} (s/n) `);

        return answer.trim().toLowerCase() === "s";
    }

    close() {
        this.rl.close();
    }
}
