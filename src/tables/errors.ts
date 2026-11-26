export type MojikitTableUnavailableReason = 'unsupported' | 'checksum-mismatch';

/** 変換表を作れない・検証に通らないときに投げるエラー */
export class MojikitTableUnavailableError extends Error {
  readonly view: string;
  readonly reason: MojikitTableUnavailableReason;

  constructor(view: string, reason: MojikitTableUnavailableReason) {
    super(
      `mojikit: conversion table "${view}" is unavailable (${reason}). Call installTables() from "mojikit/tables" once before converting.`,
    );
    this.name = 'MojikitTableUnavailableError';
    this.view = view;
    this.reason = reason;
  }
}
