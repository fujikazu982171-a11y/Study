package com.example.backend.board;

import java.time.LocalDate;
import java.util.List;

/** APIが返すJSONの形 */
public final class Dtos {

	private Dtos() {
	}

	public record LabelDto(Long id, String name, String color) {
		static LabelDto from(Label l) {
			return new LabelDto(l.getId(), l.getName(), l.getColor());
		}
	}

	public record CardDto(Long id, Long listId, String title, String description, LocalDate dueDate, int position,
			List<LabelDto> labels) {
		static CardDto from(Card c) {
			List<LabelDto> labels = c.getLabels().stream()
				.sorted(java.util.Comparator.comparing(Label::getId))
				.map(LabelDto::from)
				.toList();
			return new CardDto(c.getId(), c.getListId(), c.getTitle(), c.getDescription(), c.getDueDate(),
					c.getPosition(), labels);
		}
	}

	public record ListDto(Long id, String name, int position, List<CardDto> cards) {
	}

	public record BoardDto(List<ListDto> lists) {
	}

}
