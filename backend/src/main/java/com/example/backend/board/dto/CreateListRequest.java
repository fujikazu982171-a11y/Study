package com.example.backend.board.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** リストを登録するときに受け取る形 */
public record CreateListRequest(@NotBlank @Size(max = 50) String name) {
	public CreateListRequest {
		name = name == null ? null : name.strip();
	}
}
