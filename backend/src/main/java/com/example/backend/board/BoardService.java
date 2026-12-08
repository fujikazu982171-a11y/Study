package com.example.backend.board;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.board.Dtos.BoardDto;
import com.example.backend.board.Dtos.CardDto;
import com.example.backend.board.Dtos.CreateCardRequest;
import com.example.backend.board.Dtos.CreateListRequest;
import com.example.backend.board.Dtos.LabelDto;
import com.example.backend.board.Dtos.ListDto;
import com.example.backend.board.Dtos.ListNameDto;
import com.example.backend.board.Dtos.ListPositionDto;
import com.example.backend.board.Dtos.MoveCardRequest;
import com.example.backend.board.Dtos.MoveListRequest;
import com.example.backend.board.Dtos.UpdateCardRequest;
import com.example.backend.board.Dtos.UpdateDescriptionRequest;
import com.example.backend.board.Dtos.UpdateDueDateRequest;
import com.example.backend.board.Dtos.UpdateListRequest;

/** ボード・カード・ラベルの読み取りと、リストとカードの登録、カードの更新と削除、リスト名の更新と並べ替え */
@Service
@Transactional(readOnly = true)
public class BoardService {

	private final ListRepository lists;
	private final CardRepository cards;
	private final LabelRepository labels;

	public BoardService(ListRepository lists, CardRepository cards, LabelRepository labels) {
		this.lists = lists;
		this.cards = cards;
		this.labels = labels;
	}

	public BoardDto getBoard() {
		Map<Long, List<CardDto>> cardsByList = cards.findAllByOrderByListIdAscPositionAsc().stream()
			.map(CardDto::from)
			.collect(Collectors.groupingBy(CardDto::listId));
		List<ListDto> result = lists.findAllByOrderByPositionAsc().stream()
			.map(l -> new ListDto(l.getId(), l.getName(), l.getPosition(), cardsByList.getOrDefault(l.getId(), List.of())))
			.toList();
		return new BoardDto(result);
	}

	public Optional<CardDto> getCard(Long id) {
		return cards.findWithLabelsById(id).map(CardDto::from);
	}

	/** カードをリストの末尾に登録する。リストがなければ空を返す */
	@Transactional
	public Optional<CardDto> createCard(Long listId, CreateCardRequest request) {
		if (!lists.existsById(listId)) {
			return Optional.empty();
		}
		int position = cards.findFirstByListIdOrderByPositionDesc(listId)
			.map(card -> card.getPosition() + 1)
			.orElse(1);
		Card saved = cards.save(new Card(listId, request.title(), position));
		return Optional.of(CardDto.from(saved));
	}

	/** カードのタイトルを変更する。カードがなければ空を返す */
	@Transactional
	public Optional<CardDto> updateCard(Long id, UpdateCardRequest request) {
		return cards.findWithLabelsById(id).map(card -> {
			// 取り出したカードを書き換えると、処理の終わりに JPA がデータベースへ反映する（save は不要）
			card.changeTitle(request.title());
			return CardDto.from(card);
		});
	}

	/** カードの期限を設定・解除する。カードがなければ空を返す */
	@Transactional
	public Optional<CardDto> updateDueDate(Long id, UpdateDueDateRequest request) {
		return cards.findWithLabelsById(id).map(card -> {
			card.changeDueDate(request.dueDate());
			return CardDto.from(card);
		});
	}

	/** カードの説明を変える。カードがなければ空を返す */
	@Transactional
	public Optional<CardDto> updateDescription(Long id, UpdateDescriptionRequest request) {
		return cards.findWithLabelsById(id).map(card -> {
			card.changeDescription(request.description());
			return CardDto.from(card);
		});
	}

	/**
	 * カードを移動し、移動元と移動先の番号を1から付け直す。カードか移動先のリストがなければ空を返す。
	 * 全体が1つのトランザクションなので、途中で失敗したら何も変わらない
	 */
	@Transactional
	public Optional<CardDto> moveCard(Long id, MoveCardRequest request) {
		if (!lists.existsById(request.listId())) {
			return Optional.empty();
		}
		return cards.findWithLabelsById(id).map(card -> {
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
		});
	}

	/** カードを削除し、残りのカードの番号を1から付け直す。カードがなければ false を返す */
	@Transactional
	public boolean deleteCard(Long id) {
		return cards.findWithLabelsById(id).map(card -> {
			List<Card> rest = new ArrayList<>(cards.findByListIdOrderByPositionAsc(card.getListId()));
			rest.remove(card);
			// ラベルとの結び付きは一緒に消える。ラベル自体は残る
			cards.delete(card);
			renumber(card.getListId(), rest);
			return true;
		}).orElse(false);
	}

	private void renumber(Long listId, List<Card> ordered) {
		for (int i = 0; i < ordered.size(); i++) {
			ordered.get(i).moveTo(listId, i + 1);
		}
	}

	/** カードにラベルを付ける。カードかラベルがなければ空を返す */
	@Transactional
	public Optional<CardDto> addLabel(Long cardId, Long labelId) {
		return cards.findWithLabelsById(cardId).flatMap(card -> labels.findById(labelId).map(label -> {
			card.addLabel(label);
			return CardDto.from(card);
		}));
	}

	/** カードからラベルを外す。カードかラベルがなければ空を返す */
	@Transactional
	public Optional<CardDto> removeLabel(Long cardId, Long labelId) {
		return cards.findWithLabelsById(cardId).flatMap(card -> labels.findById(labelId).map(label -> {
			card.removeLabel(label);
			return CardDto.from(card);
		}));
	}

	/** リストを右端に登録する */
	@Transactional
	public ListDto createList(CreateListRequest request) {
		int position = lists.findFirstByOrderByPositionDesc()
			.map(list -> list.getPosition() + 1)
			.orElse(1);
		ListEntity saved = lists.save(new ListEntity(request.name(), position));
		return new ListDto(saved.getId(), saved.getName(), saved.getPosition(), List.of());
	}

	/** リスト名を変更する。リストがなければ空を返す */
	@Transactional
	public Optional<ListNameDto> updateList(Long id, UpdateListRequest request) {
		return lists.findById(id).map(list -> {
			list.changeName(request.name());
			return ListNameDto.from(list);
		});
	}

	/** リストを並べ替え、番号を1から付け直す。リストがなければ空を返す */
	@Transactional
	public Optional<ListPositionDto> moveList(Long id, MoveListRequest request) {
		List<ListEntity> ordered = new ArrayList<>(lists.findAllByOrderByPositionAsc());
		return ordered.stream().filter(list -> list.getId().equals(id)).findFirst().map(target -> {
			ordered.remove(target);
			// 右端より大きい番号を指定されたら、右端に置く
			ordered.add(Math.min(request.position() - 1, ordered.size()), target);
			for (int i = 0; i < ordered.size(); i++) {
				ordered.get(i).moveTo(i + 1);
			}
			return new ListPositionDto(target.getId(), target.getPosition());
		});
	}

	public List<LabelDto> getLabels() {
		return labels.findAllByOrderByIdAsc().stream().map(LabelDto::from).toList();
	}

}
