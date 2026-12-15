import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Item from '../models/Item';

interface ValidatedItemInput {
  name: string;
  description: string;
  variants: Array<{ label: string; value: string }>;
  basePrice: number;
}

function validateItemPayload(body: Record<string, unknown>): {
  data?: ValidatedItemInput;
  error?: string;
} {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name) {
    return { error: 'Item name is required' };
  }

  const rawPrice = body.basePrice;
  if (rawPrice === undefined || rawPrice === null || rawPrice === '') {
    return { error: 'Base price is required' };
  }
  const basePrice = Number(rawPrice);
  if (!Number.isFinite(basePrice) || basePrice <= 0) {
    return { error: 'Base price must be greater than 0' };
  }

  const description = typeof body.description === 'string' ? body.description.trim() : '';

  const variants: Array<{ label: string; value: string }> = [];
  if (body.variants !== undefined) {
    if (!Array.isArray(body.variants)) {
      return { error: 'Variants must be an array' };
    }
    for (const v of body.variants) {
      if (v && typeof v === 'object') {
        const label = typeof (v as { label?: unknown }).label === 'string'
          ? (v as { label: string }).label.trim()
          : '';
        const value = typeof (v as { value?: unknown }).value === 'string'
          ? (v as { value: string }).value.trim()
          : '';
        if (label && value) {
          variants.push({ label, value });
        }
      }
    }
  }

  return {
    data: {
      name,
      description,
      variants,
      basePrice: Math.round((basePrice + Number.EPSILON) * 100) / 100,
    },
  };
}

// GET all items
export const getAllItems = async (_req: Request, res: Response): Promise<void> => {
  try {
    const items = await Item.find().sort({ createdAt: -1 });
    res.json(items);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch items' });
  }
};

// POST create item
export const createItem = async (req: Request, res: Response): Promise<void> => {
  try {
    const { data, error } = validateItemPayload(req.body ?? {});
    if (error || !data) {
      res.status(400).json({ error: error || 'Invalid item payload' });
      return;
    }

    const item = new Item(data);
    await item.save();
    res.status(201).json(item);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create item' });
  }
};

// PUT update item
export const updateItem = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      res.status(400).json({ error: 'Invalid item ID' });
      return;
    }

    const { data, error } = validateItemPayload(req.body ?? {});
    if (error || !data) {
      res.status(400).json({ error: error || 'Invalid item payload' });
      return;
    }

    const item = await Item.findByIdAndUpdate(req.params.id, data, {
      new: true,
      runValidators: true,
    });
    if (!item) {
      res.status(404).json({ error: 'Item not found' });
      return;
    }
    res.json(item);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update item' });
  }
};

// DELETE item
export const deleteItem = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      res.status(400).json({ error: 'Invalid item ID' });
      return;
    }

    const item = await Item.findByIdAndDelete(req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Item not found' });
      return;
    }
    res.json({ message: 'Item deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete item' });
  }
};
