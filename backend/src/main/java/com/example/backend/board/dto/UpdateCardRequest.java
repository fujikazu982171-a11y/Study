package com.example.backend.board.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** カードのタイトルを更新するときに受け取る形 */
public record UpdateCardRequest(@NotBlank @Size(max = 100) String title) {
	public UpdateCardRequest {
		// 登録と同じく、前後の空白を取り除いてからチェックを受ける
		title = title == null ? null : title.strip();
	}
}
