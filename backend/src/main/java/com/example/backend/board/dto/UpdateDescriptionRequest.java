package com.example.backend.board.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.validation.constraints.Size;

/** 説明を更新するときに受け取る形。null や空欄は「説明なし」 */
public record UpdateDescriptionRequest(@JsonProperty(required = true) @Size(max = 1000) String description) {
	public UpdateDescriptionRequest {
		// 空白や改行だけなら、説明なしにそろえる
		description = description == null || description.isBlank() ? null : description;
	}
}
