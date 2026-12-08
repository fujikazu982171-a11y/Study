package com.example.backend.board.dto;

import com.example.backend.board.ListEntity;

/** リスト名を更新したあとに返す形。カードは含めない */
public record ListNameDto(Long id, String name) {
	public static ListNameDto from(ListEntity list) {
		return new ListNameDto(list.getId(), list.getName());
	}
}
