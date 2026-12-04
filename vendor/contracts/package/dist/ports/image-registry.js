export class ImageRegistryError extends Error {
    code;
    constructor(code, message) {
        super(message);
        this.code = code;
        this.name = "ImageRegistryError";
    }
    get retryable() {
        return this.code === "unavailable";
    }
}
