import { Prompt } from "./prompt.js";

export type MenuOption = {
    label: string;
    action: () => Promise<void>;
    closeMenu?: boolean;
};

export type MenuOptionsResult =
    | { success: true; options: MenuOption[] }
    | { success: false; message: string };

type MenuOptionsProvider = () => MenuOptionsResult;

export async function runMenu(
    title: string,
    getMenuOptions: MenuOptionsProvider,
    prompt: Prompt,
    closeAfterSelection = false,
): Promise<void> {
    while (true) {
        console.log(title);
        const result = getMenuOptions();

        if (!result.success) {
            console.log(result.message);
            return;
        }
        const menuOptions = result.options;
        result.options.forEach((option, index) => {
            console.log(`[ ${index + 1} ] ${option.label}`);
        });

        console.log(`
        `);

        console.log("[ 0 ] Voltar/Sair");

        console.log(`
        `);

        const text = await prompt.ask({ text: "Selecione uma opção: " });

        const choice = Number(text);

        if (
            !text ||
            !Number.isInteger(choice) ||
            choice < 0 ||
            choice > menuOptions.length
        ) {
            console.log("Opção inválida.");
            continue;
        }

        if (choice === 0) return;

        await menuOptions[choice - 1]!.action();

        if (closeAfterSelection || menuOptions[choice - 1]!.closeMenu) {
            return;
        }
    }
}
