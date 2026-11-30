import { describe, it, expect } from "vitest";
import { ru, messages, safeError, nameRu, weatherRu } from "./ru";
describe("Russian player-facing vocabulary", () => {
  it("has the exact requested branding and complete named cast", () => {
    expect(ru.title).toBe("Маленький мир Гены");
    expect(ru.subtitle).toBe("Маленький мир для птицы с большим характером.");
    expect(Object.values(ru.names)).toEqual([
      "Гена",
      "Ирина",
      "Huigi",
      "Silvestru",
      "Ksiusha",
      "Niunea",
      "Kesha",
      "Рики",
      "Серый гость",
    ]);
    expect(nameRu("Irina")).toBe("Ирина");
    expect(weatherRu("Rain")).toBe("Дождь");
  });
  it("never exposes native parse/database failures including Cyrillic input excerpts", () => {
    for (const error of [
      new SyntaxError("Unexpected token п in JSON at position0"),
      new Error("QuotaExceededError"),
      new Error("Failed to decode image"),
    ])
      expect(safeError(error)).toBe(
        "Не удалось выполнить действие. Попробуйте ещё раз или выберите другой файл.",
      );
    expect(safeError(new Error(messages["No saved garden yet."]))).toBe(
      "Сохранённого дня пока нет.",
    );
  });
});
