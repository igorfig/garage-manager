export function normalizeBrazilianPhone(phone: string): string {
    return phone.replace(/[()\s-]/g, "");
}

export function isValidBrazilianPhone(phone: string): boolean {
    return /^\d{2}9\d{8}$/.test(normalizeBrazilianPhone(phone));
}

export function maskBrazilianPhone(digits: string): string {
    if (digits.length < 2) {
        return digits ? `(${digits}` : "";
    }

    const areaCode = `(${digits.slice(0, 2)})`;

    if (digits.length === 2) {
        return areaCode;
    }

    const subscriber = digits.slice(2);
    const mobilePrefix = subscriber[0];
    const remainingDigits = subscriber.slice(1);

    if (remainingDigits.length <= 4) {
        return `${areaCode} ${mobilePrefix}${remainingDigits ? ` ${remainingDigits}` : ""}`;
    }

    return `${areaCode} ${mobilePrefix} ${remainingDigits.slice(0, 4)}-${remainingDigits.slice(4)}`;
}

export function formatBrazilianPhone(phone: string): string {
    if (!isValidBrazilianPhone(phone)) {
        return phone;
    }

    return maskBrazilianPhone(normalizeBrazilianPhone(phone));
}

export function canAppendBrazilianPhoneDigit(
    current: string,
    digit: string,
): boolean {
    if (!/^\d$/.test(digit) || current.length >= 11) {
        return false;
    }

    return current.length !== 2 || digit === "9";
}

export function normalizeMercosulPlate(plate: string): string {
    return plate.replace(/-/g, "").toUpperCase();
}

export function isValidMercosulPlate(plate: string): boolean {
    return /^[A-Z]{3}\d[A-Z]\d{2}$/.test(normalizeMercosulPlate(plate));
}

export function maskMercosulPlate(characters: string): string {
    const plate = characters.toUpperCase();

    return plate.length > 3
        ? `${plate.slice(0, 3)}-${plate.slice(3)}`
        : plate;
}

export function formatMercosulPlate(plate: string): string {
    if (!isValidMercosulPlate(plate)) {
        return plate;
    }

    return maskMercosulPlate(normalizeMercosulPlate(plate));
}

export function canAppendMercosulPlateCharacter(
    current: string,
    character: string,
): boolean {
    const normalizedCharacter = character.toUpperCase();

    if (current.length >= 7) {
        return false;
    }

    if (current.length < 3 || current.length === 4) {
        return /^[A-Z]$/.test(normalizedCharacter);
    }

    return /^\d$/.test(normalizedCharacter);
}
