import { createInterface, type Interface } from "node:readline/promises";
import { emitKeypressEvents } from "node:readline";
import { stdin, stdout } from "node:process";
import {
    canAppendBrazilianPhoneDigit,
    canAppendMercosulPlateCharacter,
    isValidBrazilianPhone,
    isValidMercosulPlate,
    maskBrazilianPhone,
    maskMercosulPlate,
    normalizeBrazilianPhone,
    normalizeMercosulPlate,
} from "../../shared/utils/brazilian-data.js";

interface Question {
    text: string;
    optional?: boolean;
}

interface InputMask {
    errorMessage: string;
    format: (value: string) => string;
    normalize: (value: string) => string;
    isValid: (value: string) => boolean;
    acceptsCharacter: (current: string, character: string) => boolean;
    transformCharacter: (character: string) => string;
}

export class Prompt {
    private rl: Interface;

    constructor() {
        this.rl = this.createReadlineInterface();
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

    async askPhone(question: Question): Promise<string> {
        return this.askMasked(question, {
            errorMessage: "Informe um telefone no formato (DD) 9 9999-9999.",
            format: maskBrazilianPhone,
            normalize: normalizeBrazilianPhone,
            isValid: isValidBrazilianPhone,
            acceptsCharacter: canAppendBrazilianPhoneDigit,
            transformCharacter: (character) => character,
        });
    }

    async askPlate(question: Question): Promise<string> {
        return this.askMasked(question, {
            errorMessage: "Informe uma placa no formato AAA-1A11.",
            format: maskMercosulPlate,
            normalize: normalizeMercosulPlate,
            isValid: isValidMercosulPlate,
            acceptsCharacter: canAppendMercosulPlateCharacter,
            transformCharacter: (character) => character.toUpperCase(),
        });
    }

    async confirm(question: string): Promise<boolean> {
        const answer = await this.rl.question(`${question} (s/n) `);

        return answer.trim().toLowerCase() === "s";
    }

    private async askMasked(
        question: Question,
        mask: InputMask,
    ): Promise<string> {
        if (!stdin.isTTY) {
            return this.askMaskedLine(question, mask);
        }

        this.rl.close();
        emitKeypressEvents(stdin);
        stdin.setRawMode(true);
        stdin.resume();
        stdout.write(question.text);

        return new Promise((resolve) => {
            let value = "";

            const cleanup = () => {
                stdin.off("keypress", onKeypress);
                stdin.setRawMode(false);
                this.rl = this.createReadlineInterface();
            };

            const redraw = () => {
                stdout.write(`\r\x1b[2K${question.text}${mask.format(value)}`);
            };

            const onKeypress = (
                character: string,
                key: { name?: string; ctrl?: boolean },
            ) => {
                if (key.ctrl && key.name === "c") {
                    cleanup();
                    stdout.write("\n");
                    process.kill(process.pid, "SIGINT");
                    return;
                }

                if (
                    key.name === "return" ||
                    character === "\r" ||
                    character === "\n"
                ) {
                    if (!value && question.optional) {
                        cleanup();
                        stdout.write("\n");
                        resolve("");
                        return;
                    }

                    if (mask.isValid(value)) {
                        cleanup();
                        stdout.write("\n");
                        resolve(mask.normalize(value));
                        return;
                    }

                    stdout.write(
                        `\n${mask.errorMessage}\n${question.text}${mask.format(value)}`,
                    );
                    return;
                }

                if (
                    key.name === "backspace" ||
                    character === "\u007f" ||
                    character === "\b"
                ) {
                    value = value.slice(0, -1);
                    redraw();
                    return;
                }

                if (
                    !key.ctrl &&
                    mask.acceptsCharacter(value, character)
                ) {
                    value += mask.transformCharacter(character);
                    redraw();
                    return;
                }

                if (character) {
                    stdout.write("\u0007");
                }
            };

            stdin.on("keypress", onKeypress);
        });
    }

    private async askMaskedLine(
        question: Question,
        mask: InputMask,
    ): Promise<string> {
        while (true) {
            const value = await this.ask(question);

            if (!value && question.optional) {
                return "";
            }

            if (mask.isValid(mask.normalize(value))) {
                return mask.normalize(value);
            }

            console.log(mask.errorMessage);
        }
    }

    private createReadlineInterface(): Interface {
        return createInterface({
            input: stdin,
            output: stdout,
        });
    }

    close() {
        this.rl.close();
    }
}
