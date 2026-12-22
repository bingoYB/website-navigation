/** @jest-environment jsdom */

import { act, fireEvent, render, screen } from "@testing-library/react";

import Select, { type Option } from "../../components/Select";
import { Field, Form, PasswordInput } from "../../components/form";

beforeAll(() => {
  // Used by the popover, missing in jsdom.
  global.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  window.matchMedia = (() => ({ matches: false })) as never;
});

const few: Option[] = ["工具", "开发", "设计"].map((label, i) => ({
  value: "v" + i,
  label,
}));
const many: Option[] = Array.from({ length: 12 }, (_, i) => ({
  value: String(i),
  label: "第" + i + "项",
  group: i < 6 ? "上卷" : "下卷",
}));
const press = (key: string) =>
  act(() => {
    fireEvent.keyDown(document.activeElement!, { key });
  });
const activeOption = () => document.querySelector("[data-active]")?.textContent;
const hidden = (container: HTMLElement) =>
  container.querySelector<HTMLInputElement>("input[type=hidden]")!.value;

describe("Select", () => {
  test("is chosen from with the keyboard and submits its value", () => {
    const onChange = jest.fn();
    const { container } = render(
      <Select
        aria-label="分类"
        name="category"
        options={few}
        defaultValue="v1"
        onChange={onChange}
      />,
    );
    const trigger = screen.getByRole("combobox", { name: "分类" });
    expect(trigger.textContent).toBe("开发");
    expect(hidden(container)).toBe("v1");

    trigger.focus();
    press("ArrowDown");
    expect(activeOption()).toBe("开发");
    press("ArrowDown");
    // The end of the list is the end.
    press("ArrowDown");
    expect(activeOption()).toBe("设计");
    press("Home");
    expect(activeOption()).toBe("工具");
    press("Enter");

    expect(onChange).toHaveBeenCalledWith("v0");
    expect(hidden(container)).toBe("v0");
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  test("typing the start of an option moves to it", () => {
    render(<Select aria-label="分类" options={few} />);
    fireEvent.click(screen.getByRole("combobox"));
    press("设");
    expect(activeOption()).toBe("设计");
  });

  test("Escape leaves the value alone", () => {
    const { container } = render(<Select name="c" options={few} />);
    fireEvent.click(screen.getByRole("combobox"));
    press("ArrowDown");
    press("Escape");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(hidden(container)).toBe("v0");
  });

  test("a long list is searched, group names included", () => {
    render(<Select aria-label="分组" options={many} />);
    fireEvent.click(screen.getByRole("combobox"));
    const search = screen.getByRole("combobox", { name: "搜索分组" });
    expect(document.activeElement).toBe(search);
    fireEvent.change(search, { target: { value: "下卷" } });
    expect(screen.getAllByRole("option")).toHaveLength(6);
    fireEvent.change(search, { target: { value: "没有这个" } });
    expect(screen.queryAllByRole("option")).toHaveLength(0);
    // Nothing to choose: Enter must not submit or pick a stale option.
    press("Enter");
    expect(screen.getByText("没有匹配的选项")).toBeTruthy();
  });
});

describe("Form", () => {
  function setup() {
    const onSubmit = jest.fn((event) => event.preventDefault());
    render(
      <Form onSubmit={onSubmit}>
        <Field label="网址">
          <input name="url" type="url" required />
        </Field>
        <Field label="密码">
          <PasswordInput name="password" required />
        </Field>
        <button>提交</button>
      </Form>,
    );
    return onSubmit;
  }
  const messages = () =>
    screen.queryAllByRole("alert").map((e) => e.textContent);

  test("names each problem and goes to the first one", () => {
    const onSubmit = setup();
    fireEvent.click(screen.getByText("提交"));
    expect(messages()).toEqual(["请填写网址", "请填写密码"]);
    expect(onSubmit).not.toHaveBeenCalled();
    const url = screen.getByLabelText("网址");
    expect(document.activeElement).toBe(url);
    expect(url.getAttribute("aria-invalid")).toBe("true");
    expect(
      document.getElementById(url.getAttribute("aria-describedby")!)
        ?.textContent,
    ).toBe("请填写网址");
  });

  test("a problem follows the typing and the form submits once solved", () => {
    const onSubmit = setup();
    fireEvent.click(screen.getByText("提交"));
    const url = screen.getByLabelText("网址");
    fireEvent.input(url, { target: { value: "example" } });
    expect(messages()[0]).toBe("请填写完整网址，以 https:// 开头");
    fireEvent.input(url, { target: { value: "https://example.com" } });
    expect(messages()).toEqual(["请填写密码"]);
    fireEvent.input(screen.getByLabelText("密码"), {
      target: { value: "example-pass" },
    });
    fireEvent.click(screen.getByText("提交"));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});
