package com.example.backend.board;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.board.dto.CardDto;
import com.example.backend.board.dto.CompleteCardResponse;
import com.example.backend.board.dto.CreateCardRequest;
import com.example.backend.board.dto.MoveCardRequest;
import com.example.backend.board.dto.SortCardsRequest;
import com.example.backend.board.dto.UpdateCardRequest;
import com.example.backend.board.dto.UpdateDescriptionRequest;
import com.example.backend.board.dto.UpdateDueDateRequest;

/**
 * カードの読み取り、登録、更新、移動、並べ替え、完了、削除と、ラベルの付け外し。対象がなければ NotFoundException を投げる。
 * 1つのメソッドが1つのトランザクションなので、途中で失敗したら何も変わらない
 */
@Service
@Transactional
public class CardService {

	private final ListRepository lists;
	private final CardRepository cards;
	private final LabelRepository labels;
	private final CompletionRepository completions;

	public CardService(ListRepository lists, CardRepository cards, LabelRepository labels,
			CompletionRepository completions) {
		this.lists = lists;
		this.cards = cards;
		this.labels = labels;
		this.completions = completions;
	}

	@Transactional(readOnly = true)
	public CardDto getCard(Long id) {
		return CardDto.from(find(id));
	}

	/** カードをリストの末尾に登録する */
	public CardDto createCard(Long listId, CreateCardRequest request) {
		lists.lockPositions();
		requireList(listId);
		int position = cards.findFirstByListIdOrderByPositionDesc(listId)
			.map(card -> card.getPosition() + 1)
			.orElse(1);
		return CardDto.from(cards.save(new Card(listId, request.title(), position)));
	}

	/** カードのタイトルを変更する */
	public CardDto updateCard(Long id, UpdateCardRequest request) {
		Card card = find(id);
		// 取り出したカードを書き換えると、処理の終わりに JPA がデータベースへ反映する（save は不要）
		card.changeTitle(request.title());
		return CardDto.from(card);
	}

	/** カードの期限を設定・解除する */
	public CardDto updateDueDate(Long id, UpdateDueDateRequest request) {
		Card card = find(id);
		card.changeDueDate(request.dueDate());
		return CardDto.from(card);
	}

	/** カードの説明を変える */
	public CardDto updateDescription(Long id, UpdateDescriptionRequest request) {
		Card card = find(id);
		card.changeDescription(request.description());
		return CardDto.from(card);
	}

	/** カードを移動し、移動元と移動先の番号を1から付け直す */
	public CardDto moveCard(Long id, MoveCardRequest request) {
		lists.lockPositions();
		requireList(request.listId());
		Card card = find(id);
		Long fromListId = card.getListId();
		List<Card> source = new ArrayList<>(cards.findByListIdOrderByPositionAsc(fromListId));
		source.remove(card);

		boolean sameList = fromListId.equals(request.listId());
		List<Card> destination = sameList ? source
				: new ArrayList<>(cards.findByListIdOrderByPositionAsc(request.listId()));
		// 末尾より大きい番号を指定されたら、末尾に置く
		destination.add(Math.min(request.position() - 1, destination.size()), card);

		if (!sameList) {
			renumber(fromListId, source);
		}
		renumber(request.listId(), destination);
		return CardDto.from(card);
	}

	/** リスト内のカードを期限順か優先度順に並べ、番号を1から付け直す */
	public void sortCards(Long listId, SortCardsRequest request) {
		lists.lockPositions();
		requireList(listId);
		List<Card> ordered = new ArrayList<>(cards.findByListIdOrderByPositionAsc(listId));
		Comparator<Card> comparator = switch (request.by()) {
			// 期限なしは後ろ
			case DUE_DATE -> Comparator.comparing(Card::getDueDate, Comparator.nullsLast(Comparator.naturalOrder()));
			case PRIORITY -> Comparator.comparingInt(this::priorityRank);
		};
		// sort は、順位が同じカードの前後を入れ替えない（元の順が残る）
		ordered.sort(comparator);
		renumber(listId, ordered);
	}

	/** カードを削除し、残りのカードの番号を1から付け直す */
	public void deleteCard(Long id) {
		lists.lockPositions();
		Card card = find(id);
		List<Card> rest = new ArrayList<>(cards.findByListIdOrderByPositionAsc(card.getListId()));
		rest.remove(card);
		// ラベル自体は残る
		cards.delete(card);
		renumber(card.getListId(), rest);
	}

	/** カードを完了する。削除して、完了の記録を1件増やす */
	public CompleteCardResponse completeCard(Long id) {
		// 同じトランザクションなので、削除と記録は、両方成功するか両方取り消される
		deleteCard(id);
		completions.save(new Completion());
		return new CompleteCardResponse(completions.count());
	}

	/** カードにラベルを付ける */
	public CardDto addLabel(Long cardId, Long labelId) {
		Card card = find(cardId);
		card.attachLabel(findLabel(labelId));
		return CardDto.from(card);
	}

	/** カードからラベルを外す */
	public CardDto removeLabel(Long cardId, Long labelId) {
		Card card = find(cardId);
		card.detachLabel(findLabel(labelId));
		return CardDto.from(card);
	}

	private Card find(Long id) {
		return cards.findWithLabelById(id).orElseThrow(NotFoundException::new);
	}

	private Label findLabel(Long id) {
		return labels.findById(id).orElseThrow(NotFoundException::new);
	}

	private void requireList(Long listId) {
		if (!lists.existsById(listId)) {
			throw new NotFoundException();
		}
	}

	/** 優先度の順位。小さいほど前に並ぶ。付けていないカードはいちばん後ろ */
	private int priorityRank(Card card) {
		if (card.getLabel() == null) {
			return 3;
		}
		return switch (card.getLabel().getColor()) {
			case "red" -> 0;
			case "yellow" -> 1;
			default -> 2;
		};
	}

	private void renumber(Long listId, List<Card> ordered) {
		for (int i = 0; i < ordered.size(); i++) {
			ordered.get(i).moveTo(listId, i + 1);
		}
	}

}
