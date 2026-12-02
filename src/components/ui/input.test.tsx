import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  DateInput,
  ReadonlyInput,
  SelectInput,
  TextareaInput,
  TextInput,
} from "./input";

describe("TextInput", () => {
  it("links the label to the field", () => {
    render(<TextInput label="Nama lengkap" />);
    expect(screen.getByLabelText("Nama lengkap")).toHaveAttribute("type", "text");
  });

  it("accepts typing", async () => {
    render(<TextInput label="Nama lengkap" />);
    const field = screen.getByLabelText("Nama lengkap");
    await userEvent.type(field, "Siti Aminah");
    expect(field).toHaveValue("Siti Aminah");
  });

  it("shows help text and connects it via aria-describedby", () => {
    render(<TextInput label="NIK" help="16 angka sesuai KTP" />);
    const field = screen.getByLabelText("NIK");
    const help = screen.getByText("16 angka sesuai KTP");
    expect(field.getAttribute("aria-describedby")).toContain(help.id);
    expect(field).not.toHaveAttribute("aria-invalid");
  });

  it("shows an error, marks the field invalid, and hides help text", () => {
    render(<TextInput label="NIK" help="16 angka" error="NIK harus 16 angka" />);
    const field = screen.getByLabelText("NIK");
    const error = screen.getByText("NIK harus 16 angka");
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(field.getAttribute("aria-describedby")).toBe(error.id);
    expect(error).toHaveAttribute("role", "alert");
    expect(screen.queryByText("16 angka")).not.toBeInTheDocument();
  });

  it("uses a provided id instead of generating one", () => {
    render(<TextInput id="nama" label="Nama" />);
    expect(screen.getByLabelText("Nama")).toHaveAttribute("id", "nama");
  });

  it("has no aria-describedby when there is neither help nor error", () => {
    render(<TextInput label="Nama" />);
    expect(screen.getByLabelText("Nama")).not.toHaveAttribute("aria-describedby");
  });
});

describe("SelectInput", () => {
  const options = [
    { value: "L", label: "Laki-laki" },
    { value: "P", label: "Perempuan" },
  ];

  it("renders the options with a placeholder", () => {
    render(<SelectInput label="Jenis kelamin" options={options} placeholder="Pilih" />);
    const select = screen.getByLabelText("Jenis kelamin");
    expect(select.tagName).toBe("SELECT");
    expect(screen.getByRole("option", { name: "Pilih" })).toHaveValue("");
    expect(screen.getAllByRole("option")).toHaveLength(3);
  });

  it("lets the user choose an option", async () => {
    render(<SelectInput label="Jenis kelamin" options={options} />);
    await userEvent.selectOptions(screen.getByLabelText("Jenis kelamin"), "P");
    expect(screen.getByLabelText("Jenis kelamin")).toHaveValue("P");
  });

  it("renders without a placeholder (corner: empty option list)", () => {
    render(<SelectInput label="RT" options={[]} />);
    expect(screen.queryAllByRole("option")).toHaveLength(0);
  });

  it("shows an error", () => {
    render(<SelectInput label="RT" options={options} error="Pilih RT" />);
    expect(screen.getByLabelText("RT")).toHaveAttribute("aria-invalid", "true");
  });
});

describe("DateInput", () => {
  it("renders a native date field", () => {
    render(<DateInput label="Tanggal lahir" />);
    expect(screen.getByLabelText("Tanggal lahir")).toHaveAttribute("type", "date");
  });

  it("hides the browser's own picker icon so only the design icon shows", () => {
    render(<DateInput label="Tanggal lahir" />);
    expect(screen.getByLabelText("Tanggal lahir").className).toContain(
      "[&::-webkit-calendar-picker-indicator]:opacity-0",
    );
  });

  it("shows an error", () => {
    render(<DateInput label="Tanggal lahir" error="Tidak boleh di masa depan" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Tidak boleh di masa depan");
  });
});

describe("ReadonlyInput", () => {
  it("is read-only and shows a lock icon", () => {
    render(<ReadonlyInput label="Usia" value="78 tahun" />);
    const field = screen.getByLabelText("Usia");
    expect(field).toHaveAttribute("readonly");
    expect(field).toHaveValue("78 tahun");
    expect(screen.getByTestId("lock-icon")).toBeInTheDocument();
  });
});

describe("TextareaInput", () => {
  it("renders a textarea that accepts multiple lines", async () => {
    render(<TextareaInput label="Catatan" />);
    const area = screen.getByLabelText("Catatan");
    expect(area.tagName).toBe("TEXTAREA");
    await userEvent.type(area, "baris 1{enter}baris 2");
    expect(area).toHaveValue("baris 1\nbaris 2");
  });

  it("respects maxLength (corner: exactly at the limit)", async () => {
    render(<TextareaInput label="Catatan" maxLength={5} />);
    const area = screen.getByLabelText("Catatan");
    await userEvent.type(area, "123456");
    expect(area).toHaveValue("12345");
  });

  it("shows an error", () => {
    render(<TextareaInput label="Catatan" error="Terlalu panjang" />);
    expect(screen.getByLabelText("Catatan")).toHaveAttribute("aria-invalid", "true");
  });
});
