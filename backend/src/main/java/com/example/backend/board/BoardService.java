package com.example.backend.board;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.board.dto.BoardDto;
import com.example.backend.board.dto.CardDto;
import com.example.backend.board.dto.ListDto;

/** ボード全体の読み取り */
@Service
@Transactional(readOnly = true)
public class BoardService {

	private final ListRepository lists;
	private final CardRepository cards;

	public BoardService(ListRepository lists, CardRepository cards) {
		this.lists = lists;
		this.cards = cards;
	}

	public BoardDto getBoard() {
		Map<Long, List<CardDto>> cardsByList = cards.findAllByOrderByListIdAscPositionAsc().stream()
			.map(CardDto::from)
			.collect(Collectors.groupingBy(CardDto::listId));
		List<ListDto> result = lists.findAllByOrderByPositionAsc().stream()
			.map(list -> new ListDto(list.getId(), list.getName(), list.getPosition(),
					cardsByList.getOrDefault(list.getId(), List.of())))
			.toList();
		return new BoardDto(result);
	}

}
