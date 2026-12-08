package com.example.backend.board.dto;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;

import com.example.backend.board.Card;
import com.example.backend.board.Label;

/** カード1枚 */
public record CardDto(Long id, Long listId, String title, String description, LocalDate dueDate, int position,
		List<LabelDto> labels) {
	public static CardDto from(Card card) {
		List<LabelDto> labels = card.getLabels().stream()
			.sorted(Comparator.comparing(Label::getId))
			.map(LabelDto::from)
			.toList();
		return new CardDto(card.getId(), card.getListId(), card.getTitle(), card.getDescription(), card.getDueDate(),
				card.getPosition(), labels);
	}
}
