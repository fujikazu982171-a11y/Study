package com.example.backend.board.dto;

import java.time.LocalDate;

import com.example.backend.board.Card;

/** カード1枚。label は付けていなければ null */
public record CardDto(Long id, Long listId, String title, String description, LocalDate dueDate, int position,
		LabelDto label) {
	public static CardDto from(Card card) {
		LabelDto label = card.getLabel() == null ? null : LabelDto.from(card.getLabel());
		return new CardDto(card.getId(), card.getListId(), card.getTitle(), card.getDescription(), card.getDueDate(),
				card.getPosition(), label);
	}
}
