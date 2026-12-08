package com.example.backend.board.dto;

import com.example.backend.board.Label;

/** ラベル（優先度） */
public record LabelDto(Long id, String name, String color) {
	public static LabelDto from(Label label) {
		return new LabelDto(label.getId(), label.getName(), label.getColor());
	}
}
