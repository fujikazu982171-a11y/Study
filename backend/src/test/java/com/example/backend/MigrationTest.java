package com.example.backend;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import javax.sql.DataSource;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
class MigrationTest {

	@Autowired
	private JdbcTemplate jdbc;

	@Autowired
	private DataSource dataSource;

	@Test
	void labelsAreKeptWhenMovingToLabelIdColumn() {
		// 別のスキーマに V4 までのテーブルを作り、データを入れてから V5 を流す
		flyway("4").migrate();
		jdbc.update("insert into v5check.cards (list_id, title, position) values (1, '高', 1), (1, 'なし', 2)");
		jdbc.update("insert into v5check.card_labels (card_id, label_id) values (1, 1)");

		flyway("5").migrate();

		assertThat(jdbc.queryForList("select label_id from v5check.cards order by id", Long.class))
			.containsExactly(1L, null);
	}

	private Flyway flyway(String target) {
		return Flyway.configure().dataSource(dataSource).schemas("v5check").target(target).load();
	}

	@Test
	void initialListsAreRegistered() {
		List<String> names = jdbc.queryForList("select name from lists order by position", String.class);
		assertThat(names).containsExactly("未着手", "作業中", "完了");
	}

	@Test
	void threePriorityLabelsAreRegistered() {
		// 他のテストが追加するラベルは除いて確認する
		List<String> colors = jdbc.queryForList(
			"select color from labels where name in ('高', '中', '低') order by id", String.class);
		assertThat(colors).containsExactly("red", "yellow", "blue");
	}

	@Test
	void deletingListAndCardKeepsLabel() {
		Long listId = insert("insert into lists (name, position) values ('x', 99) returning id");
		Long cardId = insert("insert into cards (list_id, title, position) values (?, 't', 1) returning id", listId);
		Long labelId = insert("insert into labels (name, color) values ('l', 'red') returning id");
		jdbc.update("update cards set label_id = ? where id = ?", labelId, cardId);

		jdbc.update("delete from lists where id = ?", listId);

		assertThat(count("select count(*) from cards where id = ?", cardId)).isZero();
		assertThat(count("select count(*) from labels where id = ?", labelId)).isEqualTo(1);
	}

	private Long insert(String sql, Object... args) {
		return jdbc.queryForObject(sql, Long.class, args);
	}

	private Integer count(String sql, Object... args) {
		return jdbc.queryForObject(sql, Integer.class, args);
	}

}
