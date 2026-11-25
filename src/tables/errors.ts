export type JisxTableUnavailableReason = 'unsupported' | 'checksum-mismatch';

/** 変換表を作れない・検証に通らないときに投げるエラー */
export class JisxTableUnavailableError extends Error {
  readonly view: string;
  readonly reason: JisxTableUnavailableReason;

  constructor(view: string, reason: JisxTableUnavailableReason) {
    super(
      `jisx: conversion table "${view}" is unavailable (${reason}). Call installTables() from "jisx/tables" once before converting.`,
    );
    this.name = 'JisxTableUnavailableError';
    this.view = view;
    this.reason = reason;
  }
}
