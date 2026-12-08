package com.example.backend.board.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** リスト名を更新するときに受け取る形 */
public record UpdateListRequest(@NotBlank @Size(max = 50) String name) {
	public UpdateListRequest {
		name = name == null ? null : name.strip();
	}
}
