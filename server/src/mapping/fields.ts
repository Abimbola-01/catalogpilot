import type { FieldDefinition, FieldId } from "./types";

interface FieldRule extends FieldDefinition {
  /** Normalised header names that match exactly (see normalizeHeader). */
  exact: string[];
  /** Normalised terms that match when the header merely contains them (lower confidence). */
  partial: string[];
  /** If the normalised header contains any of these, this field is never suggested. */
  blocked: string[];
}

/** Display order. Also used as the tie-breaker when two fields match equally well. */
export const FIELD_ORDER: FieldId[] = [
  "productName",
  "sku",
  "brand",
  "model",
  "category",
  "price",
  "storage",
  "condition",
  "warranty",
  "stock",
  "description",
];

// Record<FieldId, ...> makes the compiler reject a missing or misspelled field.
export const FIELD_RULES: Record<FieldId, FieldRule> = {
  productName: {
    id: "productName",
    label: "Product name",
    required: true,
    help: "The product's title as you currently list it.",
    exact: ["name", "product", "item", "title", "productname", "itemname", "producttitle"],
    partial: ["productname", "producttitle", "itemname"],
    blocked: [],
  },
  sku: {
    id: "sku",
    label: "SKU / product code",
    required: false,
    help: "Your own stock code for the item.",
    exact: ["sku", "id", "code", "productid", "itemcode", "productcode"],
    partial: ["sku", "productid", "itemcode", "productcode"],
    blocked: [],
  },
  brand: {
    id: "brand",
    label: "Brand",
    required: false,
    help: "The manufacturer or brand name.",
    exact: ["brand", "manufacturer", "make"],
    partial: ["brand", "manufacturer"],
    blocked: [],
  },
  model: {
    id: "model",
    label: "Model number",
    required: false,
    help: "The manufacturer's model or part number. We never change these.",
    exact: ["model", "mpn"],
    partial: ["modelnumber", "modelno", "partnumber"],
    blocked: [],
  },
  category: {
    id: "category",
    label: "Category",
    required: false,
    help: "For example Phones, Laptops or Accessories.",
    exact: ["category", "categories", "type", "producttype", "department"],
    partial: ["category", "producttype"],
    blocked: [],
  },
  price: {
    id: "price",
    label: "Selling price",
    required: false,
    help: "What the customer pays. We never change prices.",
    exact: ["price", "sellingprice", "saleprice", "retailprice", "unitprice"],
    partial: ["price"],
    // A cost, wholesale or discounted figure must never be mistaken for the selling price.
    blocked: ["cost", "wholesale", "purchase", "buying", "supplier", "discount", "compare", "margin"],
  },
  storage: {
    id: "storage",
    label: "Storage",
    required: false,
    help: "Storage capacity, for example 128GB. We never change it.",
    exact: ["storage", "capacity", "rom", "internalstorage"],
    partial: ["storage"],
    blocked: [],
  },
  condition: {
    id: "condition",
    label: "Condition",
    required: false,
    help: "For example Brand new or UK used. We never change it.",
    exact: ["condition", "state"],
    partial: ["condition"],
    blocked: [],
  },
  warranty: {
    id: "warranty",
    label: "Warranty",
    required: false,
    help: "Warranty terms. We never change them.",
    exact: ["warranty", "guarantee"],
    partial: ["warranty", "guarantee"],
    blocked: [],
  },
  stock: {
    id: "stock",
    label: "Stock / availability",
    required: false,
    help: "Quantity or availability. We never change it.",
    exact: ["stock", "quantity", "qty", "inventory", "availability", "instock"],
    partial: ["stock", "quantity", "inventory", "availability"],
    blocked: [],
  },
  description: {
    id: "description",
    label: "Description",
    required: false,
    help: "Your current product description.",
    exact: ["description", "desc", "details", "productdescription", "longdescription", "shortdescription"],
    partial: ["description"],
    blocked: [],
  },
};

/** The public field list sent to the client (matching rules stay on the server). */
export function getFieldDefinitions(): FieldDefinition[] {
  return FIELD_ORDER.map((id) => {
    const { label, required, help } = FIELD_RULES[id];
    return { id, label, required, help };
  });
}
