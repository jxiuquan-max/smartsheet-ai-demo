import type { TableRow } from "@/types/table";

/** 故意设置的脏数据：无货币符号、空值、大小写不统一 */
export const INITIAL_ROWS: TableRow[] = [
  { id: 1, productName: "wireless mouse", sales: "299", status: "已发货", remark: "" },
  { id: 2, productName: "USB-C HUB", sales: "189", status: "", remark: "加急" },
  { id: 3, productName: "mechanical KEYBOARD", sales: "459", status: "已发货", remark: "" },
  { id: 4, productName: "monitor stand", sales: "159", status: "待发货", remark: "" },
  { id: 5, productName: "webcam 1080p", sales: "389", status: "", remark: "" },
  { id: 6, productName: "DESK LAMP", sales: "129", status: "已发货", remark: "礼品" },
];

const PRODUCT_POOL: { correct: string; wrong: string }[] = [
  { correct: "Wireless Mouse", wrong: "wireless mouse" },
  { correct: "USB-C Hub", wrong: "usb-c hub" },
  { correct: "Mechanical Keyboard", wrong: "mechanical keyboard" },
  { correct: "Monitor Stand", wrong: "monitor stand" },
  { correct: "Webcam 1080p", wrong: "webcam 1080p" },
  { correct: "Desk Lamp", wrong: "DESK LAMP" },
  { correct: "Laptop Stand", wrong: "laptop stand" },
  { correct: "Phone Holder", wrong: "phone holder" },
  { correct: "Cable Manager", wrong: "cable manager" },
  { correct: "Screen Cleaner", wrong: "screen cleaner" },
  { correct: "HDMI Adapter", wrong: "hdmi adapter" },
  { correct: "USB Hub 4-Port", wrong: "usb hub 4-port" },
  { correct: "Keyboard Wrist Rest", wrong: "keyboard wrist rest" },
  { correct: "Mouse Pad XL", wrong: "mouse pad xl" },
  { correct: "Desk Organizer", wrong: "desk organizer" },
  { correct: "LED Strip Light", wrong: "led strip light" },
  { correct: "Webcam Cover", wrong: "webcam cover" },
  { correct: "Laptop Cooling Pad", wrong: "laptop cooling pad" },
  { correct: "Headphone Stand", wrong: "headphone stand" },
  { correct: "Document Holder", wrong: "document holder" },
];

const PRICES = ["89", "129", "159", "189", "229", "299", "359", "389", "459", "599"];

const STATUS_VALUES = ["", "待确认", "待发货", "已发货", "已签收"];

const REMARK_VALUES = ["", "加急", "礼品", "需发票", "周末配送", "易碎品"];

/**
 * 生成带随机脏数据的大表，用于演示 Focus Mode 筛选。
 * - 约 10% 行存在空值（status 或 remark 为空）
 * - 约 15% 行存在格式问题（商品名小写/大小写混乱、销售额缺少 ¥）
 */
export function generateLargeDataset(count: number): TableRow[] {
  const rows: TableRow[] = [];
  for (let i = 0; i < count; i++) {
    const id = i + 1;
    const productEntry = PRODUCT_POOL[i % PRODUCT_POOL.length];
    const useWrongFormat = Math.random() < 0.15;
    const productName = useWrongFormat ? productEntry.wrong : productEntry.correct;

    const price = PRICES[i % PRICES.length];
    const useWrongSales = Math.random() < 0.15;
    const sales = useWrongSales ? price : `¥${price}`;

    const hasMissing = Math.random() < 0.1;
    const status = hasMissing ? "" : STATUS_VALUES[1 + (i % (STATUS_VALUES.length - 1))];
    const remarkMissing = Math.random() < 0.1;
    const remark = remarkMissing ? "" : REMARK_VALUES[1 + (i % (REMARK_VALUES.length - 1))];

    rows.push({
      id,
      productName,
      sales,
      status,
      remark,
    });
  }
  return rows;
}
