package com.example.backend.board;

import java.time.LocalDate;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** APIでやり取りするJSONの形 */
public final class Dtos {

	private Dtos() {
	}

	/** カードを登録するときに受け取る形 */
	public record CreateCardRequest(@NotBlank @Size(max = 100) String title) {
		public CreateCardRequest {
			// 前後の空白（全角も含む）を取り除いてから、上のチェックを受ける
			title = title == null ? null : title.strip();
		}
	}

	/** カードを更新するときに受け取る形 */
	public record UpdateCardRequest(@NotBlank @Size(max = 100) String title) {
		public UpdateCardRequest {
			// 登録と同じく、前後の空白を取り除いてからチェックを受ける
			title = title == null ? null : title.strip();
		}
	}

	/** 期限を更新するときに受け取る形。null は期限の解除。項目そのものがない依頼は受け付けない */
	public record UpdateDueDateRequest(@JsonProperty(required = true) LocalDate dueDate) {
	}

	/** 説明を更新するときに受け取る形。null や空欄は「説明なし」 */
	public record UpdateDescriptionRequest(@JsonProperty(required = true) @Size(max = 1000) String description) {
		public UpdateDescriptionRequest {
			// 空白や改行だけなら、説明なしにそろえる
			description = description == null || description.isBlank() ? null : description;
		}
	}

	/** カードを移動するときに受け取る形。position は移動先のリストで上から何番目か（1から） */
	public record MoveCardRequest(@NotNull Long listId, @NotNull @Min(1) Integer position) {
	}

	/** リストを並べ替えるときに受け取る形。position は左から何番目か（1から） */
	public record MoveListRequest(@NotNull @Min(1) Integer position) {
	}

	/** リストを並べ替えたあとに返す形 */
	public record ListPositionDto(Long id, int position) {
	}

	/** リストを登録するときに受け取る形 */
	public record CreateListRequest(@NotBlank @Size(max = 50) String name) {
		public CreateListRequest {
			name = name == null ? null : name.strip();
		}
	}

	/** リスト名を更新するときに受け取る形 */
	public record UpdateListRequest(@NotBlank @Size(max = 50) String name) {
		public UpdateListRequest {
			name = name == null ? null : name.strip();
		}
	}

	/** リスト名を更新したあとに返す形。カードは含めない */
	public record ListNameDto(Long id, String name) {
		static ListNameDto from(ListEntity l) {
			return new ListNameDto(l.getId(), l.getName());
		}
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
