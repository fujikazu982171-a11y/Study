package com.example.backend.board;

import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.board.dto.CreateListRequest;
import com.example.backend.board.dto.ListDto;
import com.example.backend.board.dto.ListNameDto;
import com.example.backend.board.dto.ListPositionDto;
import com.example.backend.board.dto.MoveListRequest;
import com.example.backend.board.dto.UpdateListRequest;

/** リストの登録、名前の変更、並べ替え。対象がなければ NotFoundException を投げる */
@Service
@Transactional
public class ListService {

	private final ListRepository lists;

	public ListService(ListRepository lists) {
		this.lists = lists;
	}

	/** リストを右端に登録する */
	public ListDto createList(CreateListRequest request) {
		lists.lockPositions();
		int position = lists.findFirstByOrderByPositionDesc()
			.map(list -> list.getPosition() + 1)
			.orElse(1);
		ListEntity saved = lists.save(new ListEntity(request.name(), position));
		return new ListDto(saved.getId(), saved.getName(), saved.getPosition(), List.of());
	}

	/** リスト名を変更する */
	public ListNameDto updateList(Long id, UpdateListRequest request) {
		ListEntity list = lists.findById(id).orElseThrow(NotFoundException::new);
		// 取り出したリストを書き換えると、処理の終わりに JPA がデータベースへ反映する（save は不要）
		list.changeName(request.name());
		return ListNameDto.from(list);
	}

	/** リストを並べ替え、番号を1から付け直す */
	public ListPositionDto moveList(Long id, MoveListRequest request) {
		lists.lockPositions();
		List<ListEntity> ordered = new ArrayList<>(lists.findAllByOrderByPositionAsc());
		ListEntity target = ordered.stream()
			.filter(list -> list.getId().equals(id))
			.findFirst()
			.orElseThrow(NotFoundException::new);
		ordered.remove(target);
		// 右端より大きい番号を指定されたら、右端に置く
		ordered.add(Math.min(request.position() - 1, ordered.size()), target);
		renumber(ordered);
		return new ListPositionDto(target.getId(), target.getPosition());
	}

	private void renumber(List<ListEntity> ordered) {
		for (int i = 0; i < ordered.size(); i++) {
			ordered.get(i).moveTo(i + 1);
		}
	}

}
