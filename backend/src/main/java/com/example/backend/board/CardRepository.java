package com.example.backend.board;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CardRepository extends JpaRepository<Card, Long> {

	/** ラベルも一緒に取得する（カードごとの追加検索を避ける） */
	@EntityGraph(attributePaths = "label")
	List<Card> findAllByOrderByListIdAscPositionAsc();

	@EntityGraph(attributePaths = "label")
	Optional<Card> findWithLabelById(Long id);

	/** そのリストのカードを、上から順に取得する。優先度順の並べ替えで使うので、ラベルも一緒に取得する */
	@EntityGraph(attributePaths = "label")
	List<Card> findByListIdOrderByPositionAsc(Long listId);

	/** そのリストで、並び順の番号がいちばん大きいカードを1枚取得する */
	Optional<Card> findFirstByListIdOrderByPositionDesc(Long listId);

}
