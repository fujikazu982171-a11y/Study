package com.example.backend.board.dto;

import java.time.LocalDate;

import com.fasterxml.jackson.annotation.JsonProperty;

/** 期限を更新するときに受け取る形。null は期限の解除。項目そのものがない依頼は受け付けない */
public record UpdateDueDateRequest(@JsonProperty(required = true) LocalDate dueDate) {
}
