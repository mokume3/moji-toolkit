export type TableUnavailableReason = 'unsupported' | 'checksum-mismatch';

/** 変換表を作れない・検証に通らないときに投げるエラー */
export class TableUnavailableError extends Error {
  readonly view: string;
  readonly reason: TableUnavailableReason;

  constructor(view: string, reason: TableUnavailableReason) {
    super(
      `moji-toolkit: conversion table "${view}" is unavailable (${reason}). Call installTables() from "moji-toolkit/tables" once before converting.`,
    );
    this.name = 'TableUnavailableError';
    this.view = view;
    this.reason = reason;
  }
}
