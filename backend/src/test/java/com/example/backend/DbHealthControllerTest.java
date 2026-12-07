package com.example.backend;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class DbHealthControllerTest {

	@Autowired
	private MockMvcTester mvc;

	@Test
	void dbHealthReturnsOk() {
		assertThat(mvc.get().uri("/api/health/db"))
			.hasStatusOk()
			.bodyJson()
			.extractingPath("$.status").isEqualTo("ok");
	}

}
