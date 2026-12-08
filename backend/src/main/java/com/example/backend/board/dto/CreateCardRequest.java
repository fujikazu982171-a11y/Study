package com.example.backend.board.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** カードを登録するときに受け取る形 */
public record CreateCardRequest(@NotBlank @Size(max = 100) String title) {
	public CreateCardRequest {
		// 前後の空白（全角も含む）を取り除いてから、上のチェックを受ける
		title = title == null ? null : title.strip();
	}
}
