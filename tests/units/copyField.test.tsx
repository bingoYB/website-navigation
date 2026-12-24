/** @jest-environment jsdom */
import { act, fireEvent, render, screen } from "@testing-library/react";
import CopyField from "../../components/CopyField";

function setClipboard(writeText: () => Promise<void>) {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
}

async function copy(writeText: jest.Mock) {
  setClipboard(writeText);
  const onCopy = jest.fn();
  render(<CopyField value="hi@example.org" noun="邮箱" onCopy={onCopy} />);
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "复制邮箱" }));
  });
  expect(writeText).toHaveBeenCalledWith("hi@example.org");
  expect(onCopy).toHaveBeenCalledTimes(1);
  return screen.getByRole("status").textContent;
}

test("the button copies the text and says so", async () => {
  expect(await copy(jest.fn().mockResolvedValue(undefined))).toBe("已复制");
});

test("without clipboard access the text is selected instead", async () => {
  const status = await copy(jest.fn().mockRejectedValue(new Error("denied")));
  expect(status).toBe("没能自动复制，邮箱已选中，请手动复制");
  expect(getSelection().toString()).toBe("hi@example.org");
});
